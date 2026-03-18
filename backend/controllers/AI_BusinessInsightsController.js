const AI_BusinessInsightsService = require('../services/AI_BusinessInsightsService');
const AI_BusinessInsights = require('../models/AI_BusinessInsights');

// Generate business insights
exports.generateInsights = async (req, res) => {
  try {
    const { period = 'monthly' } = req.body;

    const insights = await AI_BusinessInsightsService.generateBusinessInsights(period);

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Generate business insights error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get latest insights
exports.getLatestInsights = async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;

    const insights = await AI_BusinessInsightsService.getLatestInsights(period);

    if (!insights) {
      return res.status(404).json({ error: 'No insights found. Generate insights first.' });
    }

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Get latest insights error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get insights history
exports.getInsightsHistory = async (req, res) => {
  try {
    const { period = 'monthly', limit = 12 } = req.query;

    const insights = await AI_BusinessInsights.find({ period })
      .sort({ generatedAt: -1 })
      .limit(parseInt(limit))
      .select('periodStart periodEnd keyMetrics growthMetrics generatedAt');

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Get insights history error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get churn risk users
exports.getChurnRiskUsers = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: {
        churnRiskUsers: latestInsight.churnRiskUsers,
        totalChurnRisk: latestInsight.totalChurnRisk,
        potentialRevenueLoss: latestInsight.potentialRevenueLoss
      }
    });
  } catch (error) {
    console.error('Get churn risk users error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get retention strategies
exports.getRetentionStrategies = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: latestInsight.retentionSuggestions
    });
  } catch (error) {
    console.error('Get retention strategies error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get revenue predictions
exports.getRevenuePredictions = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: {
        monthlyPrediction: latestInsight.monthlyRevenuePrediction,
        quarterlyPrediction: latestInsight.quarterlyRevenuePrediction,
        yearlyPrediction: latestInsight.yearlyRevenuePrediction,
        confidence: latestInsight.predictionConfidence,
        actualRevenue: latestInsight.actualRevenue,
        growthRate: latestInsight.growthMetrics?.revenueGrowthRate || 0
      }
    });
  } catch (error) {
    console.error('Get revenue predictions error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get trends
exports.getTrends = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: {
        trends: latestInsight.trends,
        keyInsights: latestInsight.keyInsights,
        criticalAlerts: latestInsight.criticalAlerts
      }
    });
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get executive summary
exports.getExecutiveSummary = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: {
        summary: latestInsight.executiveSummary,
        keyMetrics: latestInsight.keyMetrics,
        period: {
          start: latestInsight.periodStart,
          end: latestInsight.periodEnd
        },
        generatedAt: latestInsight.generatedAt
      }
    });
  } catch (error) {
    console.error('Get executive summary error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get segment analysis
exports.getSegmentAnalysis = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: latestInsight.segmentAnalysis
    });
  } catch (error) {
    console.error('Get segment analysis error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get feature adoption
exports.getFeatureAdoption = async (req, res) => {
  try {
    const latestInsight = await AI_BusinessInsightsService.getLatestInsights('monthly');

    if (!latestInsight) {
      return res.status(404).json({ error: 'No insights found' });
    }

    res.json({
      success: true,
      data: latestInsight.featureAdoption
    });
  } catch (error) {
    console.error('Get feature adoption error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Compare periods
exports.comparePeriods = async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;

    const insights = await AI_BusinessInsights.find({ period })
      .sort({ generatedAt: -1 })
      .limit(2);

    if (insights.length < 2) {
      return res.status(404).json({ error: 'Not enough data to compare' });
    }

    const current = insights[0];
    const previous = insights[1];

    const comparison = {
      current: {
        period: { start: current.periodStart, end: current.periodEnd },
        keyMetrics: current.keyMetrics
      },
      previous: {
        period: { start: previous.periodStart, end: previous.periodEnd },
        keyMetrics: previous.keyMetrics
      },
      changes: {
        users: current.keyMetrics.totalUsers - previous.keyMetrics.totalUsers,
        revenue: current.keyMetrics.totalRevenue - previous.keyMetrics.totalRevenue,
        mrr: current.keyMetrics.mrr - previous.keyMetrics.mrr,
        churnRate: current.keyMetrics.churnRate - previous.keyMetrics.churnRate
      }
    };

    res.json({
      success: true,
      data: comparison
    });
  } catch (error) {
    console.error('Compare periods error:', error);
    res.status(500).json({ error: error.message });
  }
};
