const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');
const AISuggestionController = require('../controllers/AISuggestionController');

// User routes - all require authentication
router.post('/suggest-title', auth, AISuggestionController.suggestMeetingTitle);
router.post('/suggest-agenda', auth, AISuggestionController.suggestMeetingAgenda);
router.post('/detect-silence', auth, AISuggestionController.detectSilenceAction);
router.post('/suggest-reply', auth, AISuggestionController.suggestChatReply);
router.post('/generate-summary', auth, AISuggestionController.generateMeetingSummary);
router.post('/extract-actions', auth, AISuggestionController.extractActionItems);
router.post('/smart-notes', auth, AISuggestionController.generateSmartNotes);
router.post('/participant-insights', auth, AISuggestionController.analyzeParticipantInsights);

// User stats
router.get('/my-usage', auth, AISuggestionController.getUserUsageStats);
router.get('/rate-limit', auth, AISuggestionController.getRateLimitStatus);
router.patch('/acceptance/:logId', auth, AISuggestionController.updateSuggestionAcceptance);

// Admin routes
router.get('/admin/logs', adminAuth, AISuggestionController.getAllUsageLogs);
router.get('/admin/analytics', adminAuth, AISuggestionController.getUsageAnalytics);

module.exports = router;
