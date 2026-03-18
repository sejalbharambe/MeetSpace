const express = require('express');
const router = express.Router();
const withdrawController = require('../controllers/withdrawController');
const { auth, superAdminAuth } = require('../middleware/auth');

router.use(auth);

// User routes
router.post('/request', withdrawController.requestWithdraw);
router.get('/my', withdrawController.getMyWithdrawals);
router.get('/balance', withdrawController.getBalance);

// Admin routes
router.use(superAdminAuth);
router.get('/', withdrawController.getAllWithdrawals);
router.post('/:id/approve', withdrawController.approveWithdraw);
router.post('/:id/reject', withdrawController.rejectWithdraw);
router.post('/:id/process', withdrawController.processWithdraw);

module.exports = router;
