const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');
const remoteControlController = require('../controllers/remoteControlController');

// Request control (host only)
router.post('/request', auth, remoteControlController.requestControl);

// Respond to request (participant)
router.post('/respond', auth, remoteControlController.respondToRequest);

// Stop control session
router.post('/stop', auth, remoteControlController.stopControl);

// Get active session for meeting
router.get('/active/:meetingId', auth, remoteControlController.getActiveSession);

// Get pending requests for participant
router.get('/pending/:meetingId', auth, remoteControlController.getPendingRequests);

// Update control mode/permissions
router.put('/mode', auth, remoteControlController.updateControlMode);

// Update quality metrics
router.post('/quality', auth, remoteControlController.updateQualityMetrics);

// Extend session time
router.post('/extend', auth, remoteControlController.extendSession);

// Get logs for a meeting (host only)
router.get('/logs/:meetingId', auth, remoteControlController.getMeetingLogs);

// Admin: Get all logs
router.get('/admin/logs', adminAuth, remoteControlController.getAllLogs);

module.exports = router;
