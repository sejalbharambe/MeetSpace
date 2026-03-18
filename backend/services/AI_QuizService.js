const { GoogleGenerativeAI } = require('@google/generative-ai');
const AI_Quizzes = require('../models/AI_Quizzes');
const AI_MeetingInsights = require('../models/AI_MeetingInsights');
const Meeting = require('../models/Meeting');

class AI_QuizService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  async generateQuizFromMeeting(meetingId, options = {}) {
    try {
      // Get transcript
      const insights = await AI_MeetingInsights.findOne({ meetingId });
      const meeting = await Meeting.findById(meetingId);
      
      if (!insights || !insights.transcript) {
        throw new Error('No transcript found for this meeting');
      }

      const transcript = insights.transcript;
      const questionCount = options.questionCount || 10;
      const difficulty = options.difficulty || 'medium';

      // Generate questions using AI
      const questions = await this.generateQuestions(transcript, questionCount, difficulty);
      
      // Extract topics covered
      const topics = insights.topics?.map(t => t.name) || [];

      // Create quiz document
      const quiz = await AI_Quizzes.create({
        meetingId,
        meetingTitle: meeting?.title || 'Meeting Quiz',
        title: `Quiz: ${meeting?.title || 'Meeting'} - ${new Date().toLocaleDateString()}`,
        description: `Auto-generated quiz based on meeting content. ${questionCount} questions.`,
        questions,
        settings: {
          timeLimit: options.timeLimit || 0,
          shuffleQuestions: options.shuffleQuestions !== false,
          shuffleOptions: options.shuffleOptions !== false,
          showCorrectAnswers: options.showCorrectAnswers !== false,
          passingScore: options.passingScore || 60,
          maxAttempts: options.maxAttempts || 3
        },
        transcriptSummary: insights.summary,
        topicsCovers: topics,
        status: 'published',
        generatedAt: new Date(),
        publishedAt: new Date()
      });

      return quiz;
    } catch (error) {
      console.error('Quiz generation error:', error);
      throw error;
    }
  }

  async generateQuestions(transcript, count, difficulty) {
    const prompt = `You are an expert quiz creator for educational purposes.

Based on this meeting transcript, create ${count} multiple choice questions to test understanding.

TRANSCRIPT:
${transcript.substring(0, 8000)}

REQUIREMENTS:
1. Create exactly ${count} questions
2. Difficulty level: ${difficulty}
3. Each question should have 4 options
4. Questions should test key concepts discussed
5. Include a mix of factual and conceptual questions
6. Provide clear explanations for correct answers

Return as JSON array:
[
  {
    "id": "q1",
    "question": "Question text here?",
    "type": "mcq",
    "options": [
      {"id": "a", "text": "Option A"},
      {"id": "b", "text": "Option B"},
      {"id": "c", "text": "Option C"},
      {"id": "d", "text": "Option D"}
    ],
    "correctAnswer": "a",
    "explanation": "Why this is correct...",
    "difficulty": "${difficulty}",
    "topic": "Topic name",
    "points": 10
  }
]

Return ONLY valid JSON, no markdown or extra text.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      const questions = JSON.parse(text);
      
      // Validate and fix question structure
      return questions.map((q, index) => ({
        id: q.id || `q${index + 1}`,
        question: q.question,
        type: q.type || 'mcq',
        options: q.options || [],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        difficulty: q.difficulty || difficulty,
        topic: q.topic || 'General',
        points: q.points || 10
      }));
    } catch (error) {
      console.error('Question generation error:', error);
      // Return fallback questions
      return this.generateFallbackQuestions(count);
    }
  }

  generateFallbackQuestions(count) {
    const questions = [];
    for (let i = 0; i < count; i++) {
      questions.push({
        id: `q${i + 1}`,
        question: `Sample Question ${i + 1}: What was discussed in this meeting?`,
        type: 'mcq',
        options: [
          { id: 'a', text: 'Option A' },
          { id: 'b', text: 'Option B' },
          { id: 'c', text: 'Option C' },
          { id: 'd', text: 'Option D' }
        ],
        correctAnswer: 'a',
        explanation: 'This is the correct answer based on the meeting content.',
        difficulty: 'medium',
        topic: 'General',
        points: 10
      });
    }
    return questions;
  }

  async submitQuiz(quizId, userId, userName, answers) {
    try {
      const quiz = await AI_Quizzes.findById(quizId);
      if (!quiz) throw new Error('Quiz not found');

      // Check max attempts
      const existingSubmissions = quiz.submissions.filter(
        s => s.userId.toString() === userId.toString()
      );
      if (existingSubmissions.length >= quiz.settings.maxAttempts) {
        throw new Error('Maximum attempts reached');
      }

      // Grade the quiz
      let totalScore = 0;
      const maxScore = quiz.questions.reduce((sum, q) => sum + q.points, 0);
      const gradedAnswers = [];

      for (const question of quiz.questions) {
        const userAnswer = answers.find(a => a.questionId === question.id);
        const isCorrect = userAnswer?.answer === question.correctAnswer;
        const pointsEarned = isCorrect ? question.points : 0;
        totalScore += pointsEarned;

        gradedAnswers.push({
          questionId: question.id,
          answer: userAnswer?.answer || '',
          isCorrect,
          pointsEarned,
          answeredAt: new Date()
        });
      }

      const percentage = Math.round((totalScore / maxScore) * 100);
      const grade = quiz.calculateGrade(percentage);

      // Create submission
      const submission = {
        userId,
        userName,
        answers: gradedAnswers,
        totalScore,
        maxScore,
        percentage,
        grade,
        timeTaken: answers.timeTaken || 0,
        submittedAt: new Date()
      };

      quiz.submissions.push(submission);
      quiz.updateStatistics();
      await quiz.save();

      return {
        submission,
        passed: percentage >= quiz.settings.passingScore,
        correctAnswers: quiz.settings.showCorrectAnswers 
          ? quiz.questions.map(q => ({ questionId: q.id, correctAnswer: q.correctAnswer, explanation: q.explanation }))
          : null
      };
    } catch (error) {
      console.error('Quiz submission error:', error);
      throw error;
    }
  }

  async getQuiz(quizId, includeAnswers = false) {
    const quiz = await AI_Quizzes.findById(quizId);
    if (!quiz) return null;

    const quizObj = quiz.toObject();
    
    // Remove correct answers if not requested
    if (!includeAnswers) {
      quizObj.questions = quizObj.questions.map(q => ({
        ...q,
        correctAnswer: undefined,
        explanation: undefined
      }));
    }

    return quizObj;
  }

  async getQuizzesByMeeting(meetingId) {
    return AI_Quizzes.find({ meetingId }).sort({ generatedAt: -1 });
  }

  async getUserQuizResults(userId) {
    const quizzes = await AI_Quizzes.find({
      'submissions.userId': userId
    });

    const results = [];
    for (const quiz of quizzes) {
      const userSubmissions = quiz.submissions.filter(
        s => s.userId.toString() === userId.toString()
      );
      results.push({
        quizId: quiz._id,
        quizTitle: quiz.title,
        meetingId: quiz.meetingId,
        submissions: userSubmissions,
        bestScore: Math.max(...userSubmissions.map(s => s.percentage)),
        attempts: userSubmissions.length,
        maxAttempts: quiz.settings.maxAttempts
      });
    }

    return results;
  }
}

module.exports = new AI_QuizService();
