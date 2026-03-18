const AISuggestionService = require('../services/AISuggestionService');
const AIUsageLog = require('../models/AIUsageLog');

// Suggest meeting title
exports.suggestMeetingTitle = async (req, res) => {
  try {
    const { participants, context } = req.body;
    const userId = req.user.id;
    
    if (!participants || !Array.isArray(participants)) {
      return res.status(400).json({
        success: false,
        error: 'Participants array is required'
      });
    }
    
    const result = await AISuggestionService.suggestMeetingTitle(
      userId,
      participants,
      context
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Suggest meeting agenda
exports.suggestMeetingAgenda = async (req, res) => {
  try {
    const { meetingTitle, participants, duration } = req.body;
    const userId = req.user.id;
    
    if (!meetingTitle) {
      return res.status(400).json({
        success: false,
        error: 'Meeting title is required'
      });
    }
    
    const result = await AISuggestionService.suggestMeetingAgenda(
      userId,
      meetingTitle,
      participants || [],
      duration || 30
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Detect silence and suggest action
exports.detectSilenceAction = async (req, res) => {
  try {
    const { meetingId, silenceDuration, meetingDuration, context } = req.body;
    const userId = req.user.id;
    
    if (!silenceDuration || !meetingDuration) {
      return res.status(400).json({
        success: false,
        error: 'Silence duration and meeting duration are required'
      });
    }
    
    const result = await AISuggestionService.detectSilenceAction(
      userId,
      meetingId,
      silenceDuration,
      meetingDuration,
      context
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Suggest chat replies
exports.suggestChatReply = async (req, res) => {
  try {
    const { meetingId, message, context } = req.body;
    const userId = req.user.id;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }
    
    const result = await AISuggestionService.suggestChatReply(
      userId,
      meetingId,
      message,
      context
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Generate meeting summary
exports.generateMeetingSummary = async (req, res) => {
  try {
    const { meetingId, transcript, metadata } = req.body;
    const userId = req.user.id;
    
    if (!transcript) {
      return res.status(400).json({
        success: false,
        error: 'Transcript is required'
      });
    }
    
    const result = await AISuggestionService.generateMeetingSummary(
      userId,
      meetingId,
      transcript,
      metadata
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Extract action items
exports.extractActionItems = async (req, res) => {
  try {
    const { meetingId, transcript } = req.body;
    const userId = req.user.id;
    
    if (!transcript) {
      return res.status(400).json({
        success: false,
        error: 'Transcript is required'
      });
    }
    
    const result = await AISuggestionService.extractActionItems(
      userId,
      meetingId,
      transcript
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Generate smart notes
exports.generateSmartNotes = async (req, res) => {
  try {
    const { meetingId, recentTranscript, existingNotes } = req.body;
    const userId = req.user.id;
    
    if (!recentTranscript) {
      return res.status(400).json({
        success: false,
        error: 'Recent transcript is required'
      });
    }
    
    const result = await AISuggestionService.generateSmartNotes(
      userId,
      meetingId,
      recentTranscript,
      existingNotes
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Analyze participant insights
exports.analyzeParticipantInsights = async (req, res) => {
  try {
    const { meetingId, participantData } = req.body;
    const userId = req.user.id;
    
    if (!participantData) {
      return res.status(400).json({
        success: false,
        error: 'Participant data is required'
      });
    }
    
    const result = await AISuggestionService.analyzeParticipantInsights(
      userId,
      meetingId,
      participantData
    );
    
    if (!result.success && result.error === 'Rate limit exceeded') {
      return res.status(429).json(result);
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get user's AI usage stats
exports.getUserUsageStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const days = parseInt(req.query.days) || 30;
    
    const stats = await AISuggestionService.getUserUsageStats(userId, days);
    
    res.json({
      success: true,
      stats,
      period: `${days} days`
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Update suggestion acceptance
exports.updateSuggestionAcceptance = async (req, res) => {
  try {
    const { logId } = req.params;
    const { accepted } = req.body;
    
    if (typeof accepted !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'Accepted must be a boolean'
      });
    }
    
    const result = await AISuggestionService.updateSuggestionAcceptance(logId, accepted);
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get rate limit status
exports.getRateLimitStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { featureType } = req.query;
    
    if (!featureType) {
      return res.status(400).json({
        success: false,
        error: 'Feature type is required'
      });
    }
    
    const status = await AISuggestionService.checkRateLimit(userId, featureType);
    
    res.json({
      success: true,
      ...status
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Admin: Get all AI usage logs
exports.getAllUsageLogs = async (req, res) => {
  try {
    const { page = 1, limit = 50, userId, featureType, status } = req.query;
    
    const filter = {};
    if (userId) filter.userId = userId;
    if (featureType) filter.featureType = featureType;
    if (status) filter.status = status;
    
    const logs = await AIUsageLog.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await AIUsageLog.countDocuments(filter);
    
    res.json({
      success: true,
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Admin: Get AI usage analytics
exports.getUsageAnalytics = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    // Usage by feature
    const byFeature = await AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: '$featureType',
          totalCalls: { $sum: 1 },
          successRate: {
            $avg: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] }
          },
          avgResponseTime: { $avg: '$responseTimeMs' },
          totalTokens: { $sum: '$tokensUsed' }
        }
      }
    ]);
    
    // Daily usage
    const dailyUsage = await AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          calls: { $sum: 1 },
          tokens: { $sum: '$tokensUsed' }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    // Top users
    const topUsers = await AIUsageLog.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: '$userId',
          totalCalls: { $sum: 1 },
          totalTokens: { $sum: '$tokensUsed' }
        }
      },
      { $sort: { totalCalls: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      }
    ]);
    
    // Acceptance rate
    const acceptanceStats = await AIUsageLog.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          accepted: { $ne: null }
        }
      },
      {
        $group: {
          _id: '$featureType',
          accepted: { $sum: { $cond: ['$accepted', 1, 0] } },
          rejected: { $sum: { $cond: ['$accepted', 0, 1] } },
          total: { $sum: 1 }
        }
      }
    ]);
    
    res.json({
      success: true,
      analytics: {
        byFeature,
        dailyUsage,
        topUsers,
        acceptanceStats,
        period: `${days} days`
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
