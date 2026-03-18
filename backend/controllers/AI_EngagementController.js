const AI_EngagementService = require('../services/AI_EngagementService');
const AI_EngagementScores = require('../models/AI_EngagementScores');

// Update user engagement metrics
exports.updateEngagement = async (req, res) => {
  try {
    const { meetingId, userId } = req.params;
    const { userName, metrics } = req.body;

    const score = await AI_EngagementService.updateUserEngagement(
      meetingId,
      userId,
      userName,
      metrics
    );

    res.json({
      success: true,
      data: score
    });
  } catch (error) {
    console.error('Update engagement error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Increment specific metric
exports.incrementMetric = async (req, res) => {
  try {
    const { meetingId, userId } = req.params;
    const { metric, amount } = req.body;

    const validMetrics = ['speakingTime', 'chatCount', 'reactionCount', 'questionsAsked', 'responsesGiven'];
    if (!validMetrics.includes(metric)) {
      return res.status(400).json({ error: 'Invalid metric' });
    }

    const score = await AI_EngagementService.incrementMetric(
      meetingId,
      userId,
      metric,
      amount || 1
    );

    res.json({
      success: true,
      data: score
    });
  } catch (error) {
    console.error('Increment metric error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get meeting leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const leaderboard = await AI_EngagementService.getLeaderboard(meetingId);

    res.json({
      success: true,
      data: leaderboard
    });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Finalize meeting engagement (call when meeting ends)
exports.finalizeMeeting = async (req, res) => {
  try {
    const { meetingId } = req.params;

    const scores = await AI_EngagementService.finalizeMeetingEngagement(meetingId);

    res.json({
      success: true,
      data: scores
    });
  } catch (error) {
    console.error('Finalize meeting error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get user's engagement score for a meeting
exports.getUserScore = async (req, res) => {
  try {
    const { meetingId, userId } = req.params;

    const score = await AI_EngagementScores.findOne({ meetingId, userId });

    if (!score) {
      return res.status(404).json({ error: 'Score not found' });
    }

    res.json({
      success: true,
      data: score
    });
  } catch (error) {
    console.error('Get user score error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get user's meeting history with engagement scores
exports.getUserHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const history = await AI_EngagementService.getUserMeetingHistory(userId);

    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Get user history error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get user's badges
exports.getUserBadges = async (req, res) => {
  try {
    const userId = req.params.userId || req.user.id;

    const scores = await AI_EngagementScores.find({ userId })
      .sort({ calculatedAt: -1 });

    // Aggregate all badges
    const allBadges = [];
    const badgeCounts = {};

    scores.forEach(score => {
      score.badges.forEach(badge => {
        allBadges.push({
          ...badge.toObject(),
          meetingId: score.meetingId,
          earnedAt: badge.awardedAt
        });
        badgeCounts[badge.type] = (badgeCounts[badge.type] || 0) + 1;
      });
    });

    res.json({
      success: true,
      data: {
        badges: allBadges,
        badgeCounts,
        totalMeetings: scores.length,
        averageScore: scores.reduce((sum, s) => sum + s.engagementScore, 0) / scores.length || 0
      }
    });
  } catch (error) {
    console.error('Get user badges error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get top performers (admin)
exports.getTopPerformers = async (req, res) => {
  try {
    const { limit = 20, period = 'all' } = req.query;

    let dateFilter = {};
    if (period === 'week') {
      dateFilter = { calculatedAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } };
    } else if (period === 'month') {
      dateFilter = { calculatedAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } };
    }

    const topPerformers = await AI_EngagementScores.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$userId',
          userName: { $first: '$userName' },
          totalScore: { $sum: '$engagementScore' },
          meetingCount: { $sum: 1 },
          avgScore: { $avg: '$engagementScore' },
          badges: { $push: '$badges' }
        }
      },
      { $sort: { totalScore: -1 } },
      { $limit: parseInt(limit) }
    ]);

    res.json({
      success: true,
      data: topPerformers
    });
  } catch (error) {
    console.error('Get top performers error:', error);
    res.status(500).json({ error: error.message });
  }
};
