const mongoose = require('mongoose');

const dailyStatsSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  
  // User stats
  newUsers: { type: Number, default: 0 },
  activeUsers: { type: Number, default: 0 },
  totalUsers: { type: Number, default: 0 },
  
  // Meeting stats
  meetingsCreated: { type: Number, default: 0 },
  meetingsCompleted: { type: Number, default: 0 },
  totalParticipants: { type: Number, default: 0 },
  averageDuration: { type: Number, default: 0 },
  
  // Revenue stats
  totalRevenue: { type: Number, default: 0 },
  subscriptionRevenue: { type: Number, default: 0 },
  webinarRevenue: { type: Number, default: 0 },
  
  // Subscription stats
  newSubscriptions: { type: Number, default: 0 },
  cancelledSubscriptions: { type: Number, default: 0 },
  freeUsers: { type: Number, default: 0 },
  proUsers: { type: Number, default: 0 },
  premiumUsers: { type: Number, default: 0 },
  
  // Engagement
  totalMessages: { type: Number, default: 0 },
  totalReactions: { type: Number, default: 0 },
  recordingsCreated: { type: Number, default: 0 },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

dailyStatsSchema.index({ date: 1 }, { unique: true });

const analyticsSchema = new mongoose.Schema({
  // Overall stats
  totalUsers: { type: Number, default: 0 },
  totalMeetings: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },
  totalSubscriptions: { type: Number, default: 0 },
  
  // Real-time
  activeMeetings: { type: Number, default: 0 },
  activeUsers: { type: Number, default: 0 },
  
  // Growth rates
  userGrowthRate: { type: Number, default: 0 },
  revenueGrowthRate: { type: Number, default: 0 },
  meetingGrowthRate: { type: Number, default: 0 },
  
  // Conversion
  conversionRate: { type: Number, default: 0 },
  churnRate: { type: Number, default: 0 },
  
  // Daily stats
  dailyStats: [dailyStatsSchema],
  
  lastUpdated: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Analytics', analyticsSchema);
