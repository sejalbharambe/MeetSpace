const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { auth } = require('../middleware/auth');

router.use(auth);

// AI Summary
router.post('/summary', aiController.generateSummary);
router.post('/action-points', aiController.extractActionPoints);
router.post('/follow-up-email', aiController.generateFollowUpEmail);

// Transcription
router.post('/transcribe', aiController.transcribeAudio);

// Quiz generation (Education mode)
router.post('/generate-quiz', aiController.generateQuiz);

// Smart suggestions
router.post('/suggestions', aiController.getSuggestions);

module.exports = router;
