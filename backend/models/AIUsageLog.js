const mongoose = require('mongoose');

const aiUsageLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  featureType: {
    type: String,
    enum: [
      'meeting_title',
      'meeting_agenda',
      'silence_detection',
      'chat_reply',
      'meeting_summary',
      'action_items',
      'smart_notes',
      'participant_insights'
    ],
    required: true
  },
  meetingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meeting'
  },
  prompt: {
    type: String
  },
  response: {
    type: String
  },
  tokensUsed: {
    type: Number,
    default: 0
  },
  responseTimeMs: {
    type: Number
  },
  status: {
    type: String,
    enum: ['success', 'error', 'rate_limited'],
    default: 'success'
  },
  errorMessage: {
    type: String
  },
  accepted: {
    type: Boolean,
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

// Index for rate limiting queries
aiUsageLogSchema.index({ userId: 1, featureType: 1, createdAt: -1 });

// Static method to check rate limit
aiUsageLogSchema.statics.checkRateLimit = async function(userId, featureType, limitPerHour = 50) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  
  const count = await this.countDocuments({
    userId,
    featureType,
    createdAt: { $gte: oneHourAgo },
    status: 'success'
  });
  
  return {
    allowed: count < limitPerHour,
    remaining: Math.max(0, limitPerHour - count),
    resetAt: new Date(oneHourAgo.getTime() + 60 * 60 * 1000)
  };
};

// Static method to get usage stats
aiUsageLogSchema.statics.getUsageStats = async function(userId, days = 30) {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  
  const stats = await this.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$featureType',
        totalCalls: { $sum: 1 },
        successfulCalls: {
          $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] }
        },
        acceptedSuggestions: {
          $sum: { $cond: [{ $eq: ['$accepted', true] }, 1, 0] }
        },
        totalTokens: { $sum: '$tokensUsed' },
        avgResponseTime: { $avg: '$responseTimeMs' }
      }
    }
  ]);
  
  return stats;
};

module.exports = mongoose.model('AIUsageLog', aiUsageLogSchema);
