const AI_RevenueService = require('../services/AI_RevenueService');
const AI_RevenueInsights = require('../models/AI_RevenueInsights');

// Analyze revenue for a specific user
exports.analyzeUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const insights = await AI_RevenueService.analyzeUserRevenue(userId);

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Analyze user revenue error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get user's revenue insights
exports.getUserInsights = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;

    const insights = await AI_RevenueInsights.findOne({ userId });

    if (!insights) {
      return res.status(404).json({ error: 'No insights found for this user' });
    }

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Get user insights error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get high-risk users (churn risk)
exports.getHighRiskUsers = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const users = await AI_RevenueService.getHighRiskUsers(parseInt(limit));

    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('Get high risk users error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get upgrade opportunities
exports.getUpgradeOpportunities = async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const users = await AI_RevenueService.getUpgradeOpportunities(parseInt(limit));

    res.json({
      success: true,
      data: users,
      count: users.length
    });
  } catch (error) {
    console.error('Get upgrade opportunities error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Analyze all users (batch job)
exports.analyzeAllUsers = async (req, res) => {
  try {
    const User = require('../models/User');
    const users = await User.find().select('_id');

    let processed = 0;
    let errors = 0;

    for (const user of users) {
      try {
        await AI_RevenueService.analyzeUserRevenue(user._id);
        processed++;
      } catch (err) {
        errors++;
        console.error(`Error analyzing user ${user._id}:`, err.message);
      }
    }

    res.json({
      success: true,
      data: {
        totalUsers: users.length,
        processed,
        errors
      }
    });
  } catch (error) {
    console.error('Analyze all users error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get revenue dashboard stats
exports.getDashboardStats = async (req, res) => {
  try {
    const [
      totalInsights,
      highRiskCount,
      upgradeOpportunityCount,
      avgLifetimeValue,
      planDistribution
    ] = await Promise.all([
      AI_RevenueInsights.countDocuments(),
      AI_RevenueInsights.countDocuments({ riskFlag: { $in: ['high', 'critical'] } }),
      AI_RevenueInsights.countDocuments({ upgradeProbability: { $gte: 50 } }),
      AI_RevenueInsights.aggregate([
        { $group: { _id: null, avg: { $avg: '$lifetimeValue' } } }
      ]),
      AI_RevenueInsights.aggregate([
        { $group: { _id: '$currentPlan', count: { $sum: 1 }, totalLTV: { $sum: '$lifetimeValue' } } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        totalAnalyzedUsers: totalInsights,
        highRiskUsers: highRiskCount,
        upgradeOpportunities: upgradeOpportunityCount,
        averageLifetimeValue: avgLifetimeValue[0]?.avg || 0,
        planDistribution: planDistribution.reduce((acc, p) => ({
          ...acc,
          [p._id || 'free']: { count: p.count, totalLTV: p.totalLTV }
        }), {})
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Process payment event (webhook handler)
exports.processPaymentEvent = async (req, res) => {
  try {
    const { userId, paymentData } = req.body;

    await AI_RevenueService.processPaymentEvent(userId, paymentData);

    res.json({
      success: true,
      message: 'Payment event processed'
    });
  } catch (error) {
    console.error('Process payment event error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get retention recommendations
exports.getRetentionRecommendations = async (req, res) => {
  try {
    const { userId } = req.params;

    const insights = await AI_RevenueInsights.findOne({ userId })
      .select('retentionStrategies upsellOpportunities churnProbability');

    if (!insights) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: {
        churnRisk: insights.churnProbability,
        retentionStrategies: insights.retentionStrategies,
        upsellOpportunities: insights.upsellOpportunities
      }
    });
  } catch (error) {
    console.error('Get retention recommendations error:', error);
    res.status(500).json({ error: error.message });
  }
};
