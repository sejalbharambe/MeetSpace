const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { auth, adminAuth, superAdminAuth } = require('../middleware/auth');

// All routes require admin authentication
router.use(auth);
router.use(adminAuth);

// Dashboard
router.get('/stats', adminController.getStats);
router.get('/dashboard', adminController.getDashboard);

// Users
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUser);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.post('/users/:id/block', adminController.blockUser);
router.post('/users/:id/unblock', adminController.unblockUser);
router.post('/users/:id/grant-premium', adminController.grantPremium);

// Meetings
router.get('/meetings', adminController.getMeetings);
router.delete('/meetings/:id', adminController.deleteMeeting);
router.post('/meetings/:id/end', adminController.forceEndMeeting);

// Recordings
router.get('/recordings', adminController.getRecordings);
router.delete('/recordings/:id', adminController.deleteRecording);

// Subscriptions
router.get('/subscriptions', adminController.getSubscriptions);
router.put('/subscriptions/:id', adminController.updateSubscription);

// Payments
router.get('/payments', adminController.getPayments);
router.post('/payments/:id/refund', adminController.refundPayment);

// Super Admin only routes
router.use(superAdminAuth);

// Admin management
router.get('/admins', adminController.getAdmins);
router.post('/admins/create', adminController.createAdmin);
router.delete('/admins/:id', adminController.deleteAdmin);
router.put('/admins/:id/role', adminController.changeAdminRole);

// Pricing control
router.get('/pricing', adminController.getPricing);
router.put('/pricing/:plan', adminController.updatePricing);

// Settings
router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);

module.exports = router;
