const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const { auth } = require('../middleware/auth');

// Public routes
router.get('/plans', subscriptionController.getPlans);

// Protected routes
router.use(auth);

router.get('/my', subscriptionController.getMySubscription);
router.post('/subscribe', subscriptionController.subscribe);
router.post('/cancel', subscriptionController.cancelSubscription);
router.post('/upgrade', subscriptionController.upgradeSubscription);
router.get('/history', subscriptionController.getSubscriptionHistory);

module.exports = router;
