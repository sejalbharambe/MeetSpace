const mongoose = require('mongoose');

const AI_EngagementScoresSchema = new mongoose.Schema({
  meetingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meeting',
    required: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  userName: {
    type: String,
    required: true
  },
  userAvatar: String,
  
  // Raw metrics
  speakingTime: {
    type: Number,
    default: 0,
    min: 0
  },
  chatCount: {
    type: Number,
    default: 0,
    min: 0
  },
  reactionCount: {
    type: Number,
    default: 0,
    min: 0
  },
  questionsAsked: {
    type: Number,
    default: 0,
    min: 0
  },
  responsesGiven: {
    type: Number,
    default: 0,
    min: 0
  },
  screenShareTime: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Calculated score
  // Formula: (speakingTime × 0.5) + (chatCount × 0.3) + (reactionCount × 0.2)
  engagementScore: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Normalized percentile (0-100)
  percentile: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  // Badges earned
  badges: [{
    type: {
      type: String,
      enum: [
        'most-active',
        'top-speaker',
        'fast-responder',
        'chat-champion',
        'engagement-master',
        'team-player',
        'idea-generator',
        'problem-solver'
      ]
    },
    name: String,
    icon: String,
    awardedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Primary badge
  primaryBadge: {
    type: String,
    enum: [
      'most-active',
      'top-speaker',
      'fast-responder',
      'chat-champion',
      'engagement-master',
      'team-player',
      'idea-generator',
      'problem-solver',
      'none'
    ],
    default: 'none'
  },
  
  // Rank in meeting
  rank: {
    type: Number,
    default: 0
  },
  
  // AI-generated insights
  insights: {
    strengths: [String],
    improvements: [String],
    participationTrend: {
      type: String,
      enum: ['increasing', 'stable', 'decreasing'],
      default: 'stable'
    }
  },
  
  calculatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for meeting + user uniqueness
AI_EngagementScoresSchema.index({ meetingId: 1, userId: 1 }, { unique: true });
AI_EngagementScoresSchema.index({ engagementScore: -1 });
AI_EngagementScoresSchema.index({ calculatedAt: -1 });

// Method to calculate engagement score
AI_EngagementScoresSchema.methods.calculateScore = function() {
  this.engagementScore = 
    (this.speakingTime * 0.5) + 
    (this.chatCount * 0.3) + 
    (this.reactionCount * 0.2);
  return this.engagementScore;
};

// Static method to assign badges
AI_EngagementScoresSchema.statics.assignBadges = async function(meetingId) {
  const scores = await this.find({ meetingId }).sort({ engagementScore: -1 });
  
  if (scores.length === 0) return;
  
  // Most Active - highest overall score
  if (scores[0]) {
    scores[0].badges.push({
      type: 'most-active',
      name: 'Most Active',
      icon: '🏆'
    });
    scores[0].primaryBadge = 'most-active';
  }
  
  // Top Speaker - highest speaking time
  const topSpeaker = scores.reduce((max, s) => 
    s.speakingTime > max.speakingTime ? s : max, scores[0]);
  if (topSpeaker && topSpeaker._id.toString() !== scores[0]?._id.toString()) {
    topSpeaker.badges.push({
      type: 'top-speaker',
      name: 'Top Speaker',
      icon: '🎤'
    });
    if (topSpeaker.primaryBadge === 'none') {
      topSpeaker.primaryBadge = 'top-speaker';
    }
  }
  
  // Chat Champion - most messages
  const chatChamp = scores.reduce((max, s) => 
    s.chatCount > max.chatCount ? s : max, scores[0]);
  if (chatChamp && chatChamp.chatCount > 0) {
    chatChamp.badges.push({
      type: 'chat-champion',
      name: 'Chat Champion',
      icon: '💬'
    });
    if (chatChamp.primaryBadge === 'none') {
      chatChamp.primaryBadge = 'chat-champion';
    }
  }
  
  // Fast Responder - most responses
  const fastResponder = scores.reduce((max, s) => 
    s.responsesGiven > max.responsesGiven ? s : max, scores[0]);
  if (fastResponder && fastResponder.responsesGiven > 0) {
    fastResponder.badges.push({
      type: 'fast-responder',
      name: 'Fast Responder',
      icon: '⚡'
    });
    if (fastResponder.primaryBadge === 'none') {
      fastResponder.primaryBadge = 'fast-responder';
    }
  }
  
  // Assign ranks
  scores.forEach((score, index) => {
    score.rank = index + 1;
  });
  
  // Save all updated scores
  await Promise.all(scores.map(s => s.save()));
  
  return scores;
};

module.exports = mongoose.model('AI_EngagementScores', AI_EngagementScoresSchema);
