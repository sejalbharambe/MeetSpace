const mongoose = require('mongoose');

const AI_BusinessInsightsSchema = new mongoose.Schema({
  // Time period this insight covers
  period: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
    default: 'monthly'
  },
  periodStart: {
    type: Date,
    required: true
  },
  periodEnd: {
    type: Date,
    required: true
  },
  
  // Revenue predictions
  monthlyRevenuePrediction: {
    type: Number,
    default: 0
  },
  quarterlyRevenuePrediction: {
    type: Number,
    default: 0
  },
  yearlyRevenuePrediction: {
    type: Number,
    default: 0
  },
  predictionConfidence: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // Actual vs Predicted
  actualRevenue: {
    type: Number,
    default: 0
  },
  predictionAccuracy: {
    type: Number,
    default: 0
  },
  
  // Growth metrics
  growthMetrics: {
    userGrowthRate: { type: Number, default: 0 },
    revenueGrowthRate: { type: Number, default: 0 },
    meetingGrowthRate: { type: Number, default: 0 },
    subscriptionGrowthRate: { type: Number, default: 0 }
  },
  
  // Trends detected
  trends: [{
    type: {
      type: String,
      enum: ['positive', 'negative', 'neutral']
    },
    metric: String,
    description: String,
    impact: {
      type: String,
      enum: ['low', 'medium', 'high']
    },
    recommendation: String
  }],
  
  // Churn analysis
  churnRiskUsers: [{
    userId: mongoose.Schema.Types.ObjectId,
    userName: String,
    userEmail: String,
    riskScore: Number,
    riskFactors: [String],
    lastActiveDate: Date,
    currentPlan: String,
    recommendedAction: String
  }],
  totalChurnRisk: {
    type: Number,
    default: 0
  },
  potentialRevenueLoss: {
    type: Number,
    default: 0
  },
  
  // Retention strategies
  retentionSuggestions: [{
    strategy: String,
    targetSegment: String,
    estimatedImpact: Number,
    estimatedCost: Number,
    roi: Number,
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    implementationSteps: [String]
  }],
  
  // Market segments
  segmentAnalysis: [{
    segment: String,
    userCount: Number,
    revenue: Number,
    growthRate: Number,
    churnRate: Number,
    avgLifetimeValue: Number
  }],
  
  // Feature adoption
  featureAdoption: [{
    feature: String,
    adoptionRate: Number,
    correlationWithRetention: Number,
    correlationWithUpgrade: Number
  }],
  
  // Pricing insights
  pricingInsights: {
    optimalPricePoints: [{
      plan: String,
      currentPrice: Number,
      suggestedPrice: Number,
      expectedImpact: Number
    }],
    priceElasticity: Number,
    competitorComparison: String
  },
  
  // Key metrics snapshot
  keyMetrics: {
    totalUsers: { type: Number, default: 0 },
    activeUsers: { type: Number, default: 0 },
    paidUsers: { type: Number, default: 0 },
    totalRevenue: { type: Number, default: 0 },
    mrr: { type: Number, default: 0 }, // Monthly Recurring Revenue
    arr: { type: Number, default: 0 }, // Annual Recurring Revenue
    arpu: { type: Number, default: 0 }, // Average Revenue Per User
    ltv: { type: Number, default: 0 }, // Lifetime Value
    cac: { type: Number, default: 0 }, // Customer Acquisition Cost
    churnRate: { type: Number, default: 0 },
    conversionRate: { type: Number, default: 0 }
  },
  
  // AI Summary
  executiveSummary: String,
  keyInsights: [String],
  criticalAlerts: [String],
  
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
AI_BusinessInsightsSchema.index({ periodStart: -1, periodEnd: -1 });
AI_BusinessInsightsSchema.index({ period: 1, generatedAt: -1 });
AI_BusinessInsightsSchema.index({ generatedAt: -1 });

module.exports = mongoose.model('AI_BusinessInsights', AI_BusinessInsightsSchema);
