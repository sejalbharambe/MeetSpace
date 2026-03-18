const AI_QuizService = require('../services/AI_QuizService');
const AI_Quizzes = require('../models/AI_Quizzes');

// Generate quiz from meeting
exports.generateQuiz = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const options = req.body;

    const quiz = await AI_QuizService.generateQuizFromMeeting(meetingId, options);

    res.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    console.error('Generate quiz error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get quiz (without answers)
exports.getQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const includeAnswers = req.query.includeAnswers === 'true' && 
      (req.user.role === 'admin' || req.user.role === 'super-admin');

    const quiz = await AI_QuizService.getQuiz(quizId, includeAnswers);

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    res.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get quizzes for a meeting
exports.getMeetingQuizzes = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const quizzes = await AI_QuizService.getQuizzesByMeeting(meetingId);

    res.json({
      success: true,
      data: quizzes
    });
  } catch (error) {
    console.error('Get meeting quizzes error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Submit quiz answers
exports.submitQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { answers, timeTaken } = req.body;
    const userId = req.user.id;
    const userName = req.user.name;

    if (!answers || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'Answers array is required' });
    }

    const result = await AI_QuizService.submitQuiz(
      quizId,
      userId,
      userName,
      { ...answers, timeTaken }
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get user's quiz results
exports.getUserResults = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;

    const results = await AI_QuizService.getUserQuizResults(userId);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    console.error('Get user results error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get quiz statistics (admin)
exports.getQuizStats = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await AI_Quizzes.findById(quizId)
      .select('title statistics questionAnalytics submissions');

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    res.json({
      success: true,
      data: {
        title: quiz.title,
        statistics: quiz.statistics,
        questionAnalytics: quiz.questionAnalytics,
        submissionCount: quiz.submissions.length
      }
    });
  } catch (error) {
    console.error('Get quiz stats error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update quiz settings
exports.updateQuizSettings = async (req, res) => {
  try {
    const { quizId } = req.params;
    const { settings } = req.body;

    const quiz = await AI_Quizzes.findByIdAndUpdate(
      quizId,
      { settings },
      { new: true }
    );

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    res.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    console.error('Update quiz settings error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Close quiz
exports.closeQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    const quiz = await AI_Quizzes.findByIdAndUpdate(
      quizId,
      { status: 'closed', closedAt: new Date() },
      { new: true }
    );

    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found' });
    }

    res.json({
      success: true,
      data: quiz
    });
  } catch (error) {
    console.error('Close quiz error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Delete quiz
exports.deleteQuiz = async (req, res) => {
  try {
    const { quizId } = req.params;

    await AI_Quizzes.findByIdAndDelete(quizId);

    res.json({
      success: true,
      message: 'Quiz deleted'
    });
  } catch (error) {
    console.error('Delete quiz error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get all quizzes (admin)
exports.getAllQuizzes = async (req, res) => {
  try {
    const { status, limit = 50, skip = 0 } = req.query;

    const query = {};
    if (status) query.status = status;

    const quizzes = await AI_Quizzes.find(query)
      .sort({ generatedAt: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .select('-submissions');

    const total = await AI_Quizzes.countDocuments(query);

    res.json({
      success: true,
      data: quizzes,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip)
      }
    });
  } catch (error) {
    console.error('Get all quizzes error:', error);
    res.status(500).json({ error: error.message });
  }
};
