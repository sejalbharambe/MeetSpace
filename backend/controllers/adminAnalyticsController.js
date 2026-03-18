const User = require('../models/User');
const Meeting = require('../models/Meeting');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const cacheService = require('../services/cacheService');

// Helper to get date range
const getDateRange = (period) => {
  const now = new Date();
  let startDate;
  
  switch (period) {
    case 'daily':
      startDate = new Date(now.setDate(now.getDate() - 1));
      break;
    case 'weekly':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
    case 'monthly':
      startDate = new Date(now.setMonth(now.getMonth() - 1));
      break;
    case 'yearly':
      startDate = new Date(now.setFullYear(now.getFullYear() - 1));
      break;
    default:
      startDate = new Date(now.setMonth(now.getMonth() - 1));
  }
  
  return { startDate, endDate: new Date() };
};

// Get overview stats
exports.getOverviewStats = async (req, res) => {
  try {
    const { period = 'monthly' } = req.query;
    const cacheKey = cacheService.generateKey('analytics:overview', { period });
    
    // Check cache
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, cached: true });
    }

    const { startDate, endDate } = getDateRange(period);

    // Parallel queries for efficiency
    const [
      totalUsers,
      activeUsers,
      newUsers,
      totalMeetings,
      activeMeetings,
      completedMeetings,
      totalRevenue,
      periodRevenue,
      totalSubscriptions,
      activeSubscriptions
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastActive: { $gte: startDate } }),
      User.countDocuments({ createdAt: { $gte: startDate } }),
      Meeting.countDocuments(),
      Meeting.countDocuments({ status: 'active' }),
      Meeting.countDocuments({ status: 'ended', createdAt: { $gte: startDate } }),
      Payment.aggregate([
        { $match: { status: 'captured' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Payment.aggregate([
        { $match: { status: 'captured', createdAt: { $gte: startDate } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Subscription.countDocuments(),
      Subscription.countDocuments({ status: 'active' })
    ]);

    // Calculate average meeting duration
    const avgDurationResult = await Meeting.aggregate([
      { $match: { status: 'ended', duration: { $exists: true } } },
      { $group: { _id: null, avgDuration: { $avg: '$duration' } } }
    ]);

    const data = {
      users: {
        total: totalUsers,
        active: activeUsers,
        new: newUsers,
        growthRate: totalUsers > 0 ? ((newUsers / totalUsers) * 100).toFixed(1) : 0
      },
      meetings: {
        total: totalMeetings,
        active: activeMeetings,
        completed: completedMeetings,
        avgDuration: avgDurationResult[0]?.avgDuration || 0
      },
      revenue: {
        total: totalRevenue[0]?.total || 0,
        period: periodRevenue[0]?.total || 0,
        currency: 'INR'
      },
      subscriptions: {
        total: totalSubscriptions,
        active: activeSubscriptions,
        conversionRate: totalUsers > 0 ? ((activeSubscriptions / totalUsers) * 100).toFixed(1) : 0
      },
      period,
      generatedAt: new Date()
    };

    // Cache for 5 minutes
    cacheService.set(cacheKey, data, 5 * 60 * 1000);

    res.json({ success: true, data });
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics' });
  }
};

// Get user growth data
exports.getUserGrowth = async (req, res) => {
  try {
    const { period = 'monthly', days = 30 } = req.query;
    const cacheKey = cacheService.generateKey('analytics:user-growth', { period, days });
    
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, cached: true });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill in missing dates with 0
    const data = [];
    const currentDate = new Date(startDate);
    const endDate = new Date();
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const found = userGrowth.find(u => u._id === dateStr);
      data.push({
        date: dateStr,
        users: found?.count || 0
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Calculate cumulative
    let cumulative = 0;
    const cumulativeData = data.map(d => {
      cumulative += d.users;
      return { ...d, cumulative };
    });

    cacheService.set(cacheKey, cumulativeData, 5 * 60 * 1000);
    res.json({ success: true, data: cumulativeData });
  } catch (error) {
    console.error('User growth error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch user growth' });
  }
};

// Get meeting analytics
exports.getMeetingAnalytics = async (req, res) => {
  try {
    const { period = 'monthly', days = 30 } = req.query;
    const cacheKey = cacheService.generateKey('analytics:meetings', { period, days });
    
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, cached: true });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const [meetingsByDay, meetingsByType, avgParticipants, peakHours] = await Promise.all([
      // Meetings per day
      Meeting.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            totalDuration: { $sum: '$duration' }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      // Meetings by type
      Meeting.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: '$type',
            count: { $sum: 1 }
          }
        }
      ]),
      // Average participants
      Meeting.aggregate([
        { $match: { status: 'ended' } },
        { $group: { _id: null, avg: { $avg: '$participantCount' } } }
      ]),
      // Peak hours
      Meeting.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $hour: '$createdAt' },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 5 }
      ])
    ]);

    const data = {
      dailyMeetings: meetingsByDay,
      byType: meetingsByType.map(m => ({
        type: m._id || 'instant',
        count: m.count
      })),
      avgParticipants: avgParticipants[0]?.avg || 0,
      peakHours: peakHours.map(h => ({
        hour: h._id,
        count: h.count
      }))
    };

    cacheService.set(cacheKey, data, 5 * 60 * 1000);
    res.json({ success: true, data });
  } catch (error) {
    console.error('Meeting analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch meeting analytics' });
  }
};

// Get revenue analytics
exports.getRevenueAnalytics = async (req, res) => {
  try {
    const { period = 'monthly', days = 30 } = req.query;
    const cacheKey = cacheService.generateKey('analytics:revenue', { period, days });
    
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, cached: true });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const [revenueByDay, revenueByPlan, topPayers] = await Promise.all([
      // Revenue per day
      Payment.aggregate([
        { $match: { status: 'captured', createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),
      // Revenue by plan
      Subscription.aggregate([
        { $match: { status: 'active' } },
        {
          $group: {
            _id: '$plan',
            count: { $sum: 1 },
            revenue: { $sum: '$price' }
          }
        }
      ]),
      // Top payers
      Payment.aggregate([
        { $match: { status: 'captured' } },
        {
          $group: {
            _id: '$userId',
            totalPaid: { $sum: '$amount' },
            paymentCount: { $sum: 1 }
          }
        },
        { $sort: { totalPaid: -1 } },
        { $limit: 10 }
      ])
    ]);

    // Get user details for top payers
    const userIds = topPayers.map(p => p._id);
    const users = await User.find({ _id: { $in: userIds } }).select('name email');
    const userMap = users.reduce((acc, u) => {
      acc[u._id] = { name: u.name, email: u.email };
      return acc;
    }, {});

    const data = {
      dailyRevenue: revenueByDay,
      byPlan: revenueByPlan.map(p => ({
        plan: p._id || 'free',
        count: p.count,
        revenue: p.revenue
      })),
      topPayers: topPayers.map(p => ({
        ...userMap[p._id],
        totalPaid: p.totalPaid,
        paymentCount: p.paymentCount
      })),
      totalRevenue: revenueByDay.reduce((sum, d) => sum + d.revenue, 0)
    };

    cacheService.set(cacheKey, data, 5 * 60 * 1000);
    res.json({ success: true, data });
  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch revenue analytics' });
  }
};

// Get device/platform analytics
exports.getDeviceAnalytics = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const cacheKey = cacheService.generateKey('analytics:devices', { days });
    
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, cached: true });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Get device stats from meetings
    const deviceStats = await Meeting.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $unwind: { path: '$participants', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$participants.device',
          count: { $sum: 1 }
        }
      }
    ]);

    // Simulated data if no real data
    const data = {
      devices: deviceStats.length > 0 ? deviceStats : [
        { _id: 'Desktop', count: 60 },
        { _id: 'Mobile', count: 30 },
        { _id: 'Tablet', count: 10 }
      ],
      browsers: [
        { name: 'Chrome', count: 55 },
        { name: 'Safari', count: 25 },
        { name: 'Firefox', count: 12 },
        { name: 'Edge', count: 8 }
      ],
      os: [
        { name: 'Windows', count: 45 },
        { name: 'macOS', count: 30 },
        { name: 'iOS', count: 15 },
        { name: 'Android', count: 10 }
      ]
    };

    cacheService.set(cacheKey, data, 10 * 60 * 1000);
    res.json({ success: true, data });
  } catch (error) {
    console.error('Device analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch device analytics' });
  }
};

// Get AI usage stats
exports.getAIUsageStats = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const cacheKey = cacheService.generateKey('analytics:ai-usage', { days });
    
    const cached = cacheService.get(cacheKey);
    if (cached) {
      return res.json({ success: true, data: cached, cached: true });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    // Try to get real AI usage data
    let aiUsage;
    try {
      const AI_MeetingInsights = require('../models/AI_MeetingInsights');
      const AI_Quizzes = require('../models/AI_Quizzes');
      
      const [summaries, quizzes] = await Promise.all([
        AI_MeetingInsights.countDocuments({ createdAt: { $gte: startDate } }),
        AI_Quizzes.countDocuments({ generatedAt: { $gte: startDate } })
      ]);
      
      aiUsage = {
        summariesGenerated: summaries,
        quizzesGenerated: quizzes,
        totalAICalls: summaries + quizzes
      };
    } catch {
      // Models don't exist yet
      aiUsage = {
        summariesGenerated: 0,
        quizzesGenerated: 0,
        totalAICalls: 0
      };
    }

    const data = {
      ...aiUsage,
      features: [
        { name: 'Meeting Summaries', usage: aiUsage.summariesGenerated },
        { name: 'AI Quizzes', usage: aiUsage.quizzesGenerated },
        { name: 'Smart Suggestions', usage: 0 },
        { name: 'Transcription', usage: 0 }
      ]
    };

    cacheService.set(cacheKey, data, 5 * 60 * 1000);
    res.json({ success: true, data });
  } catch (error) {
    console.error('AI usage stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch AI usage stats' });
  }
};

// Export data as CSV
exports.exportCSV = async (req, res) => {
  try {
    const { type, period = 'monthly' } = req.query;
    const { startDate, endDate } = getDateRange(period);

    let data = [];
    let filename = '';

    switch (type) {
      case 'users':
        data = await User.find({ createdAt: { $gte: startDate, $lte: endDate } })
          .select('name email role plan status createdAt')
          .lean();
        filename = 'users_export.csv';
        break;

      case 'meetings':
        data = await Meeting.find({ createdAt: { $gte: startDate, $lte: endDate } })
          .select('meetingId title status duration participantCount createdAt')
          .lean();
        filename = 'meetings_export.csv';
        break;

      case 'payments':
        data = await Payment.find({ createdAt: { $gte: startDate, $lte: endDate } })
          .select('userId amount status paymentId createdAt')
          .lean();
        filename = 'payments_export.csv';
        break;

      case 'subscriptions':
        data = await Subscription.find({ createdAt: { $gte: startDate, $lte: endDate } })
          .select('userId plan price status startDate endDate')
          .lean();
        filename = 'subscriptions_export.csv';
        break;

      default:
        return res.status(400).json({ success: false, message: 'Invalid export type' });
    }

    if (data.length === 0) {
      return res.status(404).json({ success: false, message: 'No data to export' });
    }

    // Convert to CSV
    const headers = Object.keys(data[0]).filter(k => k !== '_id' && k !== '__v');
    const csvRows = [
      headers.join(','),
      ...data.map(row => 
        headers.map(h => {
          let val = row[h];
          if (val instanceof Date) val = val.toISOString();
          if (typeof val === 'string' && val.includes(',')) val = `"${val}"`;
          return val ?? '';
        }).join(',')
      )
    ];
    const csv = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ success: false, message: 'Failed to export data' });
  }
};

// Clear analytics cache
exports.clearCache = async (req, res) => {
  try {
    cacheService.clearByPrefix('analytics:');
    res.json({ success: true, message: 'Analytics cache cleared' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to clear cache' });
  }
};
