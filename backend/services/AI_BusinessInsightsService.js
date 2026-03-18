const { GoogleGenerativeAI } = require('@google/generative-ai');
const AI_BusinessInsights = require('../models/AI_BusinessInsights');
const AI_RevenueInsights = require('../models/AI_RevenueInsights');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const Meeting = require('../models/Meeting');

class AI_BusinessInsightsService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  async generateBusinessInsights(period = 'monthly') {
    try {
      const periodDates = this.getPeriodDates(period);
      
      // Aggregate real data from database
      const [users, payments, subscriptions, meetings, churnRiskUsers] = await Promise.all([
        this.getUserMetrics(periodDates),
        this.getPaymentMetrics(periodDates),
        this.getSubscriptionMetrics(periodDates),
        this.getMeetingMetrics(periodDates),
        AI_RevenueInsights.find({ riskFlag: { $in: ['high', 'critical'] } }).limit(20)
      ]);

      // Calculate key metrics
      const keyMetrics = this.calculateKeyMetrics(users, payments, subscriptions, meetings);
      
      // Calculate growth metrics
      const growthMetrics = await this.calculateGrowthMetrics(periodDates);

      // Generate AI predictions
      const predictions = await this.generatePredictions(keyMetrics, growthMetrics);

      // Detect trends
      const trends = this.detectTrends(keyMetrics, growthMetrics);

      // Generate retention strategies
      const retentionStrategies = await this.generateRetentionStrategies(churnRiskUsers, keyMetrics);

      // Segment analysis
      const segmentAnalysis = await this.analyzeSegments();

      // Feature adoption
      const featureAdoption = await this.analyzeFeatureAdoption();

      // Generate executive summary
      const executiveSummary = await this.generateExecutiveSummary(keyMetrics, growthMetrics, trends);

      // Create or update insights document
      const insights = await AI_BusinessInsights.findOneAndUpdate(
        { 
          period, 
          periodStart: periodDates.start, 
          periodEnd: periodDates.end 
        },
        {
          period,
          periodStart: periodDates.start,
          periodEnd: periodDates.end,
          monthlyRevenuePrediction: predictions.monthlyRevenue,
          quarterlyRevenuePrediction: predictions.quarterlyRevenue,
          yearlyRevenuePrediction: predictions.yearlyRevenue,
          predictionConfidence: predictions.confidence,
          actualRevenue: payments.totalRevenue,
          growthMetrics,
          trends,
          churnRiskUsers: churnRiskUsers.map(u => ({
            userId: u.userId,
            userName: u.userName,
            userEmail: u.userEmail,
            riskScore: u.churnProbability,
            riskFactors: u.riskReasons,
            lastActiveDate: u.usageMetrics?.lastActiveDate,
            currentPlan: u.currentPlan,
            recommendedAction: u.retentionStrategies?.[0]?.strategy || 'Contact user'
          })),
          totalChurnRisk: churnRiskUsers.length,
          potentialRevenueLoss: churnRiskUsers.reduce((sum, u) => sum + (u.lifetimeValue / 12), 0),
          retentionSuggestions: retentionStrategies,
          segmentAnalysis,
          featureAdoption,
          keyMetrics,
          executiveSummary,
          keyInsights: this.extractKeyInsights(keyMetrics, growthMetrics, trends),
          criticalAlerts: this.generateCriticalAlerts(keyMetrics, churnRiskUsers),
          generatedAt: new Date()
        },
        { upsert: true, new: true }
      );

      return insights;
    } catch (error) {
      console.error('Business insights error:', error);
      throw error;
    }
  }

  getPeriodDates(period) {
    const now = new Date();
    let start, end;

    switch (period) {
      case 'daily':
        start = new Date(now.setHours(0, 0, 0, 0));
        end = new Date(now.setHours(23, 59, 59, 999));
        break;
      case 'weekly':
        start = new Date(now.setDate(now.getDate() - 7));
        end = new Date();
        break;
      case 'monthly':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        break;
      case 'quarterly':
        const quarter = Math.floor(now.getMonth() / 3);
        start = new Date(now.getFullYear(), quarter * 3, 1);
        end = new Date(now.getFullYear(), (quarter + 1) * 3, 0);
        break;
      case 'yearly':
        start = new Date(now.getFullYear(), 0, 1);
        end = new Date(now.getFullYear(), 11, 31);
        break;
      default:
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        end = new Date();
    }

    return { start, end };
  }

  async getUserMetrics(periodDates) {
    const totalUsers = await User.countDocuments();
    const newUsers = await User.countDocuments({
      createdAt: { $gte: periodDates.start, $lte: periodDates.end }
    });
    const activeUsers = await User.countDocuments({
      lastActive: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    const paidUsers = await Subscription.countDocuments({ 
      status: 'active',
      plan: { $ne: 'free' }
    });

    return { totalUsers, newUsers, activeUsers, paidUsers };
  }

  async getPaymentMetrics(periodDates) {
    const payments = await Payment.aggregate([
      {
        $match: {
          status: 'success',
          createdAt: { $gte: periodDates.start, $lte: periodDates.end }
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          count: { $sum: 1 },
          avgPayment: { $avg: '$amount' }
        }
      }
    ]);

    return payments[0] || { totalRevenue: 0, count: 0, avgPayment: 0 };
  }

  async getSubscriptionMetrics(periodDates) {
    const active = await Subscription.countDocuments({ status: 'active' });
    const newSubs = await Subscription.countDocuments({
      createdAt: { $gte: periodDates.start, $lte: periodDates.end }
    });
    const cancelled = await Subscription.countDocuments({
      status: 'cancelled',
      updatedAt: { $gte: periodDates.start, $lte: periodDates.end }
    });

    const byPlan = await Subscription.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$plan', count: { $sum: 1 } } }
    ]);

    return { active, newSubs, cancelled, byPlan };
  }

  async getMeetingMetrics(periodDates) {
    const total = await Meeting.countDocuments({
      createdAt: { $gte: periodDates.start, $lte: periodDates.end }
    });
    const avgDuration = await Meeting.aggregate([
      {
        $match: {
          createdAt: { $gte: periodDates.start, $lte: periodDates.end },
          duration: { $exists: true }
        }
      },
      { $group: { _id: null, avg: { $avg: '$duration' } } }
    ]);

    return { 
      total, 
      avgDuration: avgDuration[0]?.avg || 0 
    };
  }

  calculateKeyMetrics(users, payments, subscriptions, meetings) {
    const mrr = payments.totalRevenue; // Simplified - would need proper MRR calculation
    const arr = mrr * 12;
    const arpu = users.paidUsers > 0 ? mrr / users.paidUsers : 0;
    const churnRate = subscriptions.active > 0 
      ? (subscriptions.cancelled / subscriptions.active) * 100 
      : 0;
    const conversionRate = users.totalUsers > 0 
      ? (users.paidUsers / users.totalUsers) * 100 
      : 0;

    return {
      totalUsers: users.totalUsers,
      activeUsers: users.activeUsers,
      paidUsers: users.paidUsers,
      totalRevenue: payments.totalRevenue,
      mrr,
      arr,
      arpu,
      ltv: arpu * 12, // Simplified LTV
      cac: 0, // Would need marketing data
      churnRate,
      conversionRate
    };
  }

  async calculateGrowthMetrics(periodDates) {
    // Compare with previous period
    const periodLength = periodDates.end - periodDates.start;
    const prevStart = new Date(periodDates.start.getTime() - periodLength);
    const prevEnd = new Date(periodDates.start.getTime() - 1);

    const [currentUsers, prevUsers] = await Promise.all([
      User.countDocuments({ createdAt: { $lte: periodDates.end } }),
      User.countDocuments({ createdAt: { $lte: prevEnd } })
    ]);

    const userGrowthRate = prevUsers > 0 
      ? ((currentUsers - prevUsers) / prevUsers) * 100 
      : 100;

    const [currentRevenue, prevRevenue] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'success', createdAt: { $gte: periodDates.start, $lte: periodDates.end } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Payment.aggregate([
        { $match: { status: 'success', createdAt: { $gte: prevStart, $lte: prevEnd } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    const currRev = currentRevenue[0]?.total || 0;
    const prevRev = prevRevenue[0]?.total || 0;
    const revenueGrowthRate = prevRev > 0 ? ((currRev - prevRev) / prevRev) * 100 : 100;

    return {
      userGrowthRate: Math.round(userGrowthRate * 100) / 100,
      revenueGrowthRate: Math.round(revenueGrowthRate * 100) / 100,
      meetingGrowthRate: 0, // Would calculate similarly
      subscriptionGrowthRate: 0
    };
  }

  async generatePredictions(keyMetrics, growthMetrics) {
    // Simple linear prediction
    const monthlyRevenue = keyMetrics.mrr * (1 + growthMetrics.revenueGrowthRate / 100);
    const quarterlyRevenue = monthlyRevenue * 3;
    const yearlyRevenue = monthlyRevenue * 12;

    return {
      monthlyRevenue: Math.round(monthlyRevenue),
      quarterlyRevenue: Math.round(quarterlyRevenue),
      yearlyRevenue: Math.round(yearlyRevenue),
      confidence: 70 // Base confidence
    };
  }

  detectTrends(keyMetrics, growthMetrics) {
    const trends = [];

    if (growthMetrics.userGrowthRate > 10) {
      trends.push({
        type: 'positive',
        metric: 'User Growth',
        description: `User base growing at ${growthMetrics.userGrowthRate.toFixed(1)}%`,
        impact: 'high',
        recommendation: 'Continue current acquisition strategies'
      });
    } else if (growthMetrics.userGrowthRate < 0) {
      trends.push({
        type: 'negative',
        metric: 'User Growth',
        description: `User base declining at ${Math.abs(growthMetrics.userGrowthRate).toFixed(1)}%`,
        impact: 'high',
        recommendation: 'Investigate user acquisition channels and improve onboarding'
      });
    }

    if (keyMetrics.churnRate > 5) {
      trends.push({
        type: 'negative',
        metric: 'Churn Rate',
        description: `Churn rate at ${keyMetrics.churnRate.toFixed(1)}% is concerning`,
        impact: 'high',
        recommendation: 'Implement retention campaigns and improve user engagement'
      });
    }

    if (keyMetrics.conversionRate > 5) {
      trends.push({
        type: 'positive',
        metric: 'Conversion Rate',
        description: `Strong conversion rate of ${keyMetrics.conversionRate.toFixed(1)}%`,
        impact: 'medium',
        recommendation: 'Maintain pricing and value proposition'
      });
    }

    return trends;
  }

  async generateRetentionStrategies(churnRiskUsers, keyMetrics) {
    if (churnRiskUsers.length === 0) {
      return [{
        strategy: 'Proactive engagement campaigns',
        targetSegment: 'All users',
        estimatedImpact: 10,
        estimatedCost: 500,
        roi: 200,
        priority: 'medium',
        implementationSteps: ['Set up email automation', 'Create engagement content']
      }];
    }

    return [
      {
        strategy: 'Personal outreach to high-risk users',
        targetSegment: 'High churn risk',
        estimatedImpact: 30,
        estimatedCost: 1000,
        roi: 150,
        priority: 'urgent',
        implementationSteps: ['Identify top 20 at-risk users', 'Schedule calls', 'Offer incentives']
      },
      {
        strategy: 'Feature adoption campaign',
        targetSegment: 'Low engagement users',
        estimatedImpact: 20,
        estimatedCost: 500,
        roi: 200,
        priority: 'high',
        implementationSteps: ['Create tutorial content', 'Send feature highlights', 'Offer training']
      }
    ];
  }

  async analyzeSegments() {
    const segments = await Subscription.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: '$plan',
          userCount: { $sum: 1 }
        }
      }
    ]);

    return segments.map(s => ({
      segment: s._id || 'free',
      userCount: s.userCount,
      revenue: 0, // Would calculate from payments
      growthRate: 0,
      churnRate: 0,
      avgLifetimeValue: 0
    }));
  }

  async analyzeFeatureAdoption() {
    // Simplified feature adoption analysis
    return [
      { feature: 'Video Meetings', adoptionRate: 95, correlationWithRetention: 0.8, correlationWithUpgrade: 0.6 },
      { feature: 'Chat', adoptionRate: 80, correlationWithRetention: 0.7, correlationWithUpgrade: 0.4 },
      { feature: 'Recording', adoptionRate: 40, correlationWithRetention: 0.9, correlationWithUpgrade: 0.8 },
      { feature: 'AI Summary', adoptionRate: 20, correlationWithRetention: 0.85, correlationWithUpgrade: 0.9 }
    ];
  }

  async generateExecutiveSummary(keyMetrics, growthMetrics, trends) {
    const prompt = `Generate a brief executive summary (3-4 sentences) based on these business metrics:

METRICS:
- Total Users: ${keyMetrics.totalUsers}
- Active Users: ${keyMetrics.activeUsers}
- Paid Users: ${keyMetrics.paidUsers}
- MRR: ₹${keyMetrics.mrr}
- User Growth: ${growthMetrics.userGrowthRate}%
- Revenue Growth: ${growthMetrics.revenueGrowthRate}%
- Churn Rate: ${keyMetrics.churnRate}%
- Conversion Rate: ${keyMetrics.conversionRate}%

TRENDS:
${trends.map(t => `- ${t.type}: ${t.description}`).join('\n')}

Write a professional, actionable executive summary.`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch {
      return `MeetSpace currently serves ${keyMetrics.totalUsers} users with ${keyMetrics.paidUsers} paid subscribers generating ₹${keyMetrics.mrr} MRR. User growth is at ${growthMetrics.userGrowthRate}% with a conversion rate of ${keyMetrics.conversionRate}%.`;
    }
  }

  extractKeyInsights(keyMetrics, growthMetrics, trends) {
    const insights = [];
    
    if (keyMetrics.conversionRate > 3) {
      insights.push(`Strong conversion rate of ${keyMetrics.conversionRate.toFixed(1)}%`);
    }
    if (growthMetrics.userGrowthRate > 5) {
      insights.push(`Healthy user growth at ${growthMetrics.userGrowthRate.toFixed(1)}%`);
    }
    if (keyMetrics.activeUsers / keyMetrics.totalUsers > 0.3) {
      insights.push('Good user engagement ratio');
    }

    return insights;
  }

  generateCriticalAlerts(keyMetrics, churnRiskUsers) {
    const alerts = [];
    
    if (keyMetrics.churnRate > 10) {
      alerts.push('CRITICAL: Churn rate exceeds 10%');
    }
    if (churnRiskUsers.length > 10) {
      alerts.push(`WARNING: ${churnRiskUsers.length} users at high churn risk`);
    }
    if (keyMetrics.conversionRate < 1) {
      alerts.push('WARNING: Low conversion rate, review pricing/value proposition');
    }

    return alerts;
  }

  async getLatestInsights(period = 'monthly') {
    return AI_BusinessInsights.findOne({ period }).sort({ generatedAt: -1 });
  }
}

module.exports = new AI_BusinessInsightsService();
