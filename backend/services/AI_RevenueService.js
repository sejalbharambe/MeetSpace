const { GoogleGenerativeAI } = require('@google/generative-ai');
const AI_RevenueInsights = require('../models/AI_RevenueInsights');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const Meeting = require('../models/Meeting');

class AI_RevenueService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  async analyzeUserRevenue(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) throw new Error('User not found');

      // Get payment history
      const payments = await Payment.find({ userId, status: 'success' }).sort({ createdAt: -1 });
      const subscription = await Subscription.findOne({ userId, status: 'active' });
      const meetingCount = await Meeting.countDocuments({ host: userId });

      // Calculate metrics
      const lifetimeValue = payments.reduce((sum, p) => sum + p.amount, 0);
      const totalPayments = payments.length;
      const averagePayment = totalPayments > 0 ? lifetimeValue / totalPayments : 0;

      // Analyze payment behavior
      const onTimePayments = payments.filter(p => !p.isLate).length;
      const latePayments = payments.filter(p => p.isLate).length;
      const failedPayments = await Payment.countDocuments({ userId, status: 'failed' });

      // Usage metrics
      const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const recentMeetings = await Meeting.find({ host: userId, createdAt: { $gte: lastMonth } });
      const meetingsPerMonth = recentMeetings.length;
      const avgDuration = recentMeetings.length > 0 
        ? recentMeetings.reduce((sum, m) => sum + (m.duration || 0), 0) / recentMeetings.length 
        : 0;

      // Calculate predictions using AI
      const predictions = await this.generatePredictions(user, payments, subscription, {
        meetingsPerMonth,
        avgDuration,
        lifetimeValue,
        totalPayments
      });

      // Create or update insights
      const insights = await AI_RevenueInsights.findOneAndUpdate(
        { userId },
        {
          userId,
          userEmail: user.email,
          userName: user.name,
          lifetimeValue,
          totalPayments,
          averagePayment,
          currentPlan: subscription?.plan || 'free',
          subscriptionStartDate: subscription?.startDate,
          subscriptionEndDate: subscription?.endDate,
          upgradeProbability: predictions.upgradeProbability,
          churnProbability: predictions.churnProbability,
          recommendedPlan: predictions.recommendedPlan,
          recommendationReason: predictions.recommendationReason,
          usageMetrics: {
            meetingsPerMonth,
            averageMeetingDuration: avgDuration,
            featuresUsed: predictions.featuresUsed || [],
            loginFrequency: user.loginCount || 0,
            lastActiveDate: user.lastActive
          },
          riskFlag: predictions.riskFlag,
          riskReasons: predictions.riskReasons,
          paymentBehavior: {
            onTimePayments,
            latePayments,
            failedPayments,
            refundRequests: 0,
            paymentMethod: payments[0]?.method || 'unknown'
          },
          retentionStrategies: predictions.retentionStrategies,
          upsellOpportunities: predictions.upsellOpportunities,
          generatedAt: new Date()
        },
        { upsert: true, new: true }
      );

      return insights;
    } catch (error) {
      console.error('Revenue analysis error:', error);
      throw error;
    }
  }

  async generatePredictions(user, payments, subscription, usage) {
    const prompt = `Analyze this user's payment and usage data to predict their behavior.

USER DATA:
- Name: ${user.name}
- Current Plan: ${subscription?.plan || 'free'}
- Total Payments: ${payments.length}
- Lifetime Value: ₹${usage.lifetimeValue}
- Meetings per Month: ${usage.meetingsPerMonth}
- Average Meeting Duration: ${usage.avgDuration} minutes
- Account Age: ${Math.floor((Date.now() - new Date(user.createdAt)) / (1000 * 60 * 60 * 24))} days

PAYMENT HISTORY:
${payments.slice(0, 5).map(p => `- ₹${p.amount} on ${p.createdAt}`).join('\n')}

Provide predictions as JSON:
{
  "upgradeProbability": number (0-100),
  "churnProbability": number (0-100),
  "recommendedPlan": "free" | "pro" | "premium" | "enterprise",
  "recommendationReason": "brief explanation",
  "riskFlag": "none" | "low" | "medium" | "high" | "critical",
  "riskReasons": ["reason1", "reason2"],
  "featuresUsed": ["feature1", "feature2"],
  "retentionStrategies": [
    {
      "strategy": "description",
      "priority": "high",
      "estimatedImpact": 20
    }
  ],
  "upsellOpportunities": [
    {
      "feature": "feature name",
      "likelihood": 75,
      "potentialRevenue": 199
    }
  ]
}

Return ONLY valid JSON.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(text);
    } catch {
      // Default predictions based on simple rules
      return this.calculateDefaultPredictions(user, payments, subscription, usage);
    }
  }

  calculateDefaultPredictions(user, payments, subscription, usage) {
    const currentPlan = subscription?.plan || 'free';
    let upgradeProbability = 0;
    let churnProbability = 0;
    let recommendedPlan = 'pro';
    let riskFlag = 'none';
    const riskReasons = [];

    // Calculate upgrade probability
    if (currentPlan === 'free') {
      if (usage.meetingsPerMonth >= 4) upgradeProbability += 30;
      if (usage.avgDuration >= 30) upgradeProbability += 20;
      if (payments.length > 0) upgradeProbability += 25;
      recommendedPlan = 'pro';
    } else if (currentPlan === 'pro') {
      if (usage.meetingsPerMonth >= 10) upgradeProbability += 40;
      if (usage.avgDuration >= 60) upgradeProbability += 25;
      recommendedPlan = 'premium';
    }

    // Calculate churn probability
    const daysSinceLastActive = user.lastActive 
      ? Math.floor((Date.now() - new Date(user.lastActive)) / (1000 * 60 * 60 * 24))
      : 30;
    
    if (daysSinceLastActive > 14) {
      churnProbability += 30;
      riskReasons.push('Inactive for over 2 weeks');
    }
    if (daysSinceLastActive > 30) {
      churnProbability += 30;
      riskFlag = 'high';
      riskReasons.push('No activity in 30+ days');
    }
    if (usage.meetingsPerMonth === 0) {
      churnProbability += 20;
      riskReasons.push('No meetings this month');
    }

    // Set risk flag
    if (churnProbability >= 60) riskFlag = 'critical';
    else if (churnProbability >= 40) riskFlag = 'high';
    else if (churnProbability >= 20) riskFlag = 'medium';
    else if (churnProbability > 0) riskFlag = 'low';

    return {
      upgradeProbability: Math.min(100, upgradeProbability),
      churnProbability: Math.min(100, churnProbability),
      recommendedPlan,
      recommendationReason: currentPlan === 'free' 
        ? 'User shows good engagement, likely to benefit from Pro features'
        : 'User actively uses platform, consider premium features',
      riskFlag,
      riskReasons,
      featuresUsed: ['video-meetings', 'chat'],
      retentionStrategies: churnProbability > 30 ? [
        {
          strategy: 'Send re-engagement email with special offer',
          priority: 'high',
          estimatedImpact: 25
        },
        {
          strategy: 'Offer free trial of premium features',
          priority: 'medium',
          estimatedImpact: 15
        }
      ] : [],
      upsellOpportunities: upgradeProbability > 30 ? [
        {
          feature: currentPlan === 'free' ? 'Recording' : 'AI Summary',
          likelihood: upgradeProbability,
          potentialRevenue: currentPlan === 'free' ? 199 : 499
        }
      ] : []
    };
  }

  async getHighRiskUsers(limit = 20) {
    return AI_RevenueInsights.find({ 
      riskFlag: { $in: ['high', 'critical'] } 
    })
    .sort({ churnProbability: -1 })
    .limit(limit);
  }

  async getUpgradeOpportunities(limit = 20) {
    return AI_RevenueInsights.find({ 
      upgradeProbability: { $gte: 50 } 
    })
    .sort({ upgradeProbability: -1 })
    .limit(limit);
  }

  async processPaymentEvent(userId, paymentData) {
    // Re-analyze user after new payment
    await this.analyzeUserRevenue(userId);
  }
}

module.exports = new AI_RevenueService();
