const mongoose = require('mongoose');

const AI_RevenueInsightsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  userEmail: String,
  userName: String,
  
  // Lifetime metrics
  lifetimeValue: {
    type: Number,
    default: 0,
    min: 0
  },
  totalPayments: {
    type: Number,
    default: 0,
    min: 0
  },
  averagePayment: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // Current subscription
  currentPlan: {
    type: String,
    enum: ['free', 'pro', 'premium', 'enterprise'],
    default: 'free'
  },
  subscriptionStartDate: Date,
  subscriptionEndDate: Date,
  
  // AI Predictions
  upgradeProbability: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  churnProbability: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  recommendedPlan: {
    type: String,
    enum: ['free', 'pro', 'premium', 'enterprise'],
    default: 'pro'
  },
  recommendationReason: String,
  
  // Usage patterns
  usageMetrics: {
    meetingsPerMonth: { type: Number, default: 0 },
    averageMeetingDuration: { type: Number, default: 0 },
    featuresUsed: [String],
    loginFrequency: { type: Number, default: 0 },
    lastActiveDate: Date
  },
  
  // Risk analysis
  riskFlag: {
    type: String,
    enum: ['none', 'low', 'medium', 'high', 'critical'],
    default: 'none'
  },
  riskReasons: [String],
  
  // Payment behavior
  paymentBehavior: {
    onTimePayments: { type: Number, default: 0 },
    latePayments: { type: Number, default: 0 },
    failedPayments: { type: Number, default: 0 },
    refundRequests: { type: Number, default: 0 },
    paymentMethod: String,
    averageTimeBetweenPayments: Number
  },
  
  // Engagement correlation
  engagementToRevenueRatio: {
    type: Number,
    default: 0
  },
  
  // AI suggestions
  retentionStrategies: [{
    strategy: String,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    estimatedImpact: Number
  }],
  
  // Upsell opportunities
  upsellOpportunities: [{
    feature: String,
    likelihood: Number,
    potentialRevenue: Number
  }],
  
  // Historical trend
  monthlyRevenueTrend: [{
    month: String,
    revenue: Number,
    meetingCount: Number
  }],
  
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
AI_RevenueInsightsSchema.index({ userId: 1 });
AI_RevenueInsightsSchema.index({ upgradeProbability: -1 });
AI_RevenueInsightsSchema.index({ churnProbability: -1 });
AI_RevenueInsightsSchema.index({ lifetimeValue: -1 });
AI_RevenueInsightsSchema.index({ riskFlag: 1 });

module.exports = mongoose.model('AI_RevenueInsights', AI_RevenueInsightsSchema);
