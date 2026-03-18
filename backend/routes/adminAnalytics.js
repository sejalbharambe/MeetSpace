const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');
const analyticsController = require('../controllers/adminAnalyticsController');

// All routes require admin access
router.use(auth, adminAuth);

// Overview stats
router.get('/overview', analyticsController.getOverviewStats);

// User growth
router.get('/users/growth', analyticsController.getUserGrowth);

// Meeting analytics
router.get('/meetings', analyticsController.getMeetingAnalytics);

// Revenue analytics
router.get('/revenue', analyticsController.getRevenueAnalytics);

// Device analytics
router.get('/devices', analyticsController.getDeviceAnalytics);

// AI usage stats
router.get('/ai-usage', analyticsController.getAIUsageStats);

// Export CSV
router.get('/export', analyticsController.exportCSV);

// Clear cache
router.post('/clear-cache', analyticsController.clearCache);

module.exports = router;
