const mongoose = require('mongoose');

const AI_MeetingInsightsSchema = new mongoose.Schema({
  meetingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meeting',
    required: true,
    unique: true
  },
  transcript: {
    type: String,
    default: ''
  },
  summary: {
    type: String,
    required: true
  },
  actionPoints: [{
    id: String,
    task: String,
    assignee: String,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    dueDate: String,
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'completed'],
      default: 'pending'
    }
  }],
  highlights: [{
    id: String,
    topic: String,
    description: String,
    timestamp: String,
    importance: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    }
  }],
  followUpEmail: {
    subject: String,
    body: String,
    recipients: [String]
  },
  keyDecisions: [{
    decision: String,
    madeBy: String,
    timestamp: String
  }],
  participants: [{
    userId: mongoose.Schema.Types.ObjectId,
    name: String,
    speakingTime: Number,
    contributionScore: Number
  }],
  sentiment: {
    overall: {
      type: String,
      enum: ['positive', 'neutral', 'negative'],
      default: 'neutral'
    },
    score: {
      type: Number,
      min: -1,
      max: 1,
      default: 0
    }
  },
  topics: [{
    name: String,
    duration: Number,
    percentage: Number
  }],
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
AI_MeetingInsightsSchema.index({ meetingId: 1 });
AI_MeetingInsightsSchema.index({ generatedAt: -1 });

module.exports = mongoose.model('AI_MeetingInsights', AI_MeetingInsightsSchema);
