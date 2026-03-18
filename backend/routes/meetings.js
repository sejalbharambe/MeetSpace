const express = require('express');
const router = express.Router();
const meetingController = require('../controllers/meetingController');
const { auth } = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Meeting CRUD
router.post('/create', meetingController.createMeeting);
router.post('/join/:meetingId', meetingController.joinMeeting);
router.post('/leave/:meetingId', meetingController.leaveMeeting);
router.post('/end/:meetingId', meetingController.endMeeting);
router.get('/:meetingId', meetingController.getMeeting);
router.get('/', meetingController.getUserMeetings);

// Meeting actions
router.post('/:meetingId/message', meetingController.sendMessage);
router.post('/:meetingId/transcript', meetingController.addTranscript);
router.get('/:meetingId/leaderboard', meetingController.getLeaderboard);

// Scheduled meetings
router.post('/schedule', meetingController.scheduleMeeting);
router.get('/scheduled/upcoming', meetingController.getUpcomingMeetings);

module.exports = router;
