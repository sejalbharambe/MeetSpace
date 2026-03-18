const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true
  },
  question: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['mcq', 'true-false', 'short-answer'],
    default: 'mcq'
  },
  options: [{
    id: String,
    text: String
  }],
  correctAnswer: {
    type: String,
    required: true
  },
  explanation: String,
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    default: 'medium'
  },
  topic: String,
  points: {
    type: Number,
    default: 10
  }
});

const SubmissionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: String,
  answers: [{
    questionId: String,
    answer: String,
    isCorrect: Boolean,
    pointsEarned: Number,
    answeredAt: Date
  }],
  totalScore: {
    type: Number,
    default: 0
  },
  maxScore: {
    type: Number,
    default: 0
  },
  percentage: {
    type: Number,
    default: 0
  },
  grade: {
    type: String,
    enum: ['A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'],
    default: 'F'
  },
  timeTaken: Number, // in seconds
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

const AI_QuizzesSchema = new mongoose.Schema({
  meetingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meeting',
    required: true
  },
  meetingTitle: String,
  
  // Quiz metadata
  title: {
    type: String,
    required: true
  },
  description: String,
  
  // Questions generated from transcript
  questions: [QuestionSchema],
  
  // Quiz settings
  settings: {
    timeLimit: Number, // in minutes, 0 = no limit
    shuffleQuestions: { type: Boolean, default: true },
    shuffleOptions: { type: Boolean, default: true },
    showCorrectAnswers: { type: Boolean, default: true },
    passingScore: { type: Number, default: 60 },
    maxAttempts: { type: Number, default: 1 }
  },
  
  // Statistics
  statistics: {
    totalAttempts: { type: Number, default: 0 },
    averageScore: { type: Number, default: 0 },
    highestScore: { type: Number, default: 0 },
    lowestScore: { type: Number, default: 0 },
    passRate: { type: Number, default: 0 }
  },
  
  // Per-question analytics
  questionAnalytics: [{
    questionId: String,
    correctCount: { type: Number, default: 0 },
    incorrectCount: { type: Number, default: 0 },
    skipCount: { type: Number, default: 0 },
    averageTime: Number // seconds
  }],
  
  // Submissions
  submissions: [SubmissionSchema],
  
  // Source transcript summary
  transcriptSummary: String,
  topicsCovers: [String],
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'published', 'closed'],
    default: 'published'
  },
  
  generatedAt: {
    type: Date,
    default: Date.now
  },
  publishedAt: Date,
  closedAt: Date
}, {
  timestamps: true
});

// Indexes
AI_QuizzesSchema.index({ meetingId: 1 });
AI_QuizzesSchema.index({ status: 1 });
AI_QuizzesSchema.index({ generatedAt: -1 });

// Method to calculate grade
AI_QuizzesSchema.methods.calculateGrade = function(percentage) {
  if (percentage >= 95) return 'A+';
  if (percentage >= 90) return 'A';
  if (percentage >= 85) return 'B+';
  if (percentage >= 80) return 'B';
  if (percentage >= 75) return 'C+';
  if (percentage >= 70) return 'C';
  if (percentage >= 60) return 'D';
  return 'F';
};

// Method to update statistics
AI_QuizzesSchema.methods.updateStatistics = function() {
  const submissions = this.submissions;
  if (submissions.length === 0) return;
  
  const scores = submissions.map(s => s.percentage);
  this.statistics.totalAttempts = submissions.length;
  this.statistics.averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  this.statistics.highestScore = Math.max(...scores);
  this.statistics.lowestScore = Math.min(...scores);
  this.statistics.passRate = (submissions.filter(s => 
    s.percentage >= this.settings.passingScore).length / submissions.length) * 100;
};

module.exports = mongoose.model('AI_Quizzes', AI_QuizzesSchema);
