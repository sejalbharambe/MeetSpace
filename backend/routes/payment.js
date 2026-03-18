const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const paymentController = require('../controllers/paymentController');

// Create order - requires auth
router.post('/create-order', auth, paymentController.createOrder);

// Verify payment - requires auth
router.post('/verify', auth, paymentController.verifyPayment);

// Get payment history - requires auth
router.get('/history', auth, paymentController.getPaymentHistory);

// Razorpay webhook - no auth required (verified by signature)
router.post('/webhook', express.raw({ type: 'application/json' }), paymentController.handleWebhook);

module.exports = router;
