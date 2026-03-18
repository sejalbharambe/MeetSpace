const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');

// Import controllers
const AI_MeetingBrainController = require('../controllers/AI_MeetingBrainController');
const AI_EngagementController = require('../controllers/AI_EngagementController');
const AI_RevenueController = require('../controllers/AI_RevenueController');
const AI_QuizController = require('../controllers/AI_QuizController');
const AI_BusinessInsightsController = require('../controllers/AI_BusinessInsightsController');
const AI_SecurityController = require('../controllers/AI_SecurityController');

// ==========================================
// AI MEETING BRAIN ROUTES
// ==========================================

// Generate meeting insights
router.post('/meeting-brain/:meetingId/generate', auth, AI_MeetingBrainController.generateInsights);

// Get meeting insights
router.get('/meeting-brain/:meetingId', auth, AI_MeetingBrainController.getInsights);

// Process transcript chunk (real-time)
router.post('/meeting-brain/:meetingId/transcript', auth, AI_MeetingBrainController.processTranscriptChunk);

// Get summary
router.get('/meeting-brain/:meetingId/summary', auth, AI_MeetingBrainController.getSummary);

// Get action points
router.get('/meeting-brain/:meetingId/action-points', auth, AI_MeetingBrainController.getActionPoints);

// Update action point
router.patch('/meeting-brain/:meetingId/action-points/:actionId', auth, AI_MeetingBrainController.updateActionPoint);

// Get follow-up email
router.get('/meeting-brain/:meetingId/follow-up-email', auth, AI_MeetingBrainController.getFollowUpEmail);

// Get user's meeting insights
router.get('/meeting-brain/user/all', auth, AI_MeetingBrainController.getUserMeetingInsights);

// ==========================================
// AI ENGAGEMENT ROUTES
// ==========================================

// Update user engagement
router.post('/engagement/:meetingId/:userId', auth, AI_EngagementController.updateEngagement);

// Increment metric
router.post('/engagement/:meetingId/:userId/increment', auth, AI_EngagementController.incrementMetric);

// Get leaderboard
router.get('/engagement/:meetingId/leaderboard', auth, AI_EngagementController.getLeaderboard);

// Finalize meeting engagement
router.post('/engagement/:meetingId/finalize', auth, AI_EngagementController.finalizeMeeting);

// Get user score for meeting
router.get('/engagement/:meetingId/:userId', auth, AI_EngagementController.getUserScore);

// Get user's engagement history
router.get('/engagement/user/history', auth, AI_EngagementController.getUserHistory);

// Get user's badges
router.get('/engagement/user/:userId/badges', auth, AI_EngagementController.getUserBadges);

// Get top performers (admin)
router.get('/engagement/admin/top-performers', adminAuth, AI_EngagementController.getTopPerformers);

// ==========================================
// AI REVENUE ROUTES (Admin only)
// ==========================================

// Analyze user revenue
router.post('/revenue/analyze/:userId', adminAuth, AI_RevenueController.analyzeUser);

// Get user insights
router.get('/revenue/user/:userId', adminAuth, AI_RevenueController.getUserInsights);

// Get high risk users
router.get('/revenue/high-risk', adminAuth, AI_RevenueController.getHighRiskUsers);

// Get upgrade opportunities
router.get('/revenue/upgrade-opportunities', adminAuth, AI_RevenueController.getUpgradeOpportunities);

// Analyze all users (batch)
router.post('/revenue/analyze-all', adminAuth, AI_RevenueController.analyzeAllUsers);

// Get dashboard stats
router.get('/revenue/dashboard', adminAuth, AI_RevenueController.getDashboardStats);

// Process payment event
router.post('/revenue/payment-event', auth, AI_RevenueController.processPaymentEvent);

// Get retention recommendations
router.get('/revenue/retention/:userId', adminAuth, AI_RevenueController.getRetentionRecommendations);

// ==========================================
// AI QUIZ ROUTES
// ==========================================

// Generate quiz from meeting
router.post('/quiz/generate/:meetingId', auth, AI_QuizController.generateQuiz);

// Get quiz
router.get('/quiz/:quizId', auth, AI_QuizController.getQuiz);

// Get meeting quizzes
router.get('/quiz/meeting/:meetingId', auth, AI_QuizController.getMeetingQuizzes);

// Submit quiz
router.post('/quiz/:quizId/submit', auth, AI_QuizController.submitQuiz);

// Get user results
router.get('/quiz/user/:userId/results', auth, AI_QuizController.getUserResults);

// Get quiz stats (admin)
router.get('/quiz/:quizId/stats', adminAuth, AI_QuizController.getQuizStats);

// Update quiz settings
router.patch('/quiz/:quizId/settings', auth, AI_QuizController.updateQuizSettings);

// Close quiz
router.post('/quiz/:quizId/close', auth, AI_QuizController.closeQuiz);

// Delete quiz
router.delete('/quiz/:quizId', auth, AI_QuizController.deleteQuiz);

// Get all quizzes (admin)
router.get('/quiz/admin/all', adminAuth, AI_QuizController.getAllQuizzes);

// ==========================================
// AI BUSINESS INSIGHTS ROUTES (Admin only)
// ==========================================

// Generate business insights
router.post('/business-insights/generate', adminAuth, AI_BusinessInsightsController.generateInsights);

// Get latest insights
router.get('/business-insights/latest', adminAuth, AI_BusinessInsightsController.getLatestInsights);

// Get insights history
router.get('/business-insights/history', adminAuth, AI_BusinessInsightsController.getInsightsHistory);

// Get churn risk users
router.get('/business-insights/churn-risk', adminAuth, AI_BusinessInsightsController.getChurnRiskUsers);

// Get retention strategies
router.get('/business-insights/retention-strategies', adminAuth, AI_BusinessInsightsController.getRetentionStrategies);

// Get revenue predictions
router.get('/business-insights/revenue-predictions', adminAuth, AI_BusinessInsightsController.getRevenuePredictions);

// Get trends
router.get('/business-insights/trends', adminAuth, AI_BusinessInsightsController.getTrends);

// Get executive summary
router.get('/business-insights/executive-summary', adminAuth, AI_BusinessInsightsController.getExecutiveSummary);

// Get segment analysis
router.get('/business-insights/segments', adminAuth, AI_BusinessInsightsController.getSegmentAnalysis);

// Get feature adoption
router.get('/business-insights/feature-adoption', adminAuth, AI_BusinessInsightsController.getFeatureAdoption);

// Compare periods
router.get('/business-insights/compare', adminAuth, AI_BusinessInsightsController.comparePeriods);

// ==========================================
// AI SECURITY ROUTES
// ==========================================

// Track login (internal use)
router.post('/security/track-login', AI_SecurityController.trackLogin);

// Check if IP is blocked
router.get('/security/check-ip/:ip', AI_SecurityController.checkIP);

// Get user risk score
router.get('/security/user-risk/:userId', adminAuth, AI_SecurityController.getUserRiskScore);

// Get alerts for review (admin)
router.get('/security/alerts', adminAuth, AI_SecurityController.getAlerts);

// Get single alert
router.get('/security/alerts/:alertId', adminAuth, AI_SecurityController.getAlert);

// Update alert status
router.patch('/security/alerts/:alertId/status', adminAuth, AI_SecurityController.updateAlertStatus);

// Take action on alert
router.post('/security/alerts/:alertId/action', adminAuth, AI_SecurityController.takeAction);

// Get security dashboard stats
router.get('/security/dashboard', adminAuth, AI_SecurityController.getDashboardStats);

// Detect abnormal payment
router.post('/security/detect-payment', auth, AI_SecurityController.detectAbnormalPayment);

// Check rapid signup
router.post('/security/check-signup', AI_SecurityController.checkRapidSignup);

// Get user alerts
router.get('/security/user/:userId/alerts', adminAuth, AI_SecurityController.getUserAlerts);

// Get IP alerts
router.get('/security/ip/:ip/alerts', adminAuth, AI_SecurityController.getIPAlerts);

// Get critical alerts
router.get('/security/critical', adminAuth, AI_SecurityController.getCriticalAlerts);

module.exports = router;
