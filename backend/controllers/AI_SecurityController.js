const AI_SecurityService = require('../services/AI_SecurityService');
const AI_SecurityAlerts = require('../models/AI_SecurityAlerts');

// Track login attempt
exports.trackLogin = async (req, res) => {
  try {
    const { email, success } = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const deviceInfo = {
      userAgent: req.headers['user-agent']
    };

    const record = await AI_SecurityService.trackLoginAttempt(
      email,
      ipAddress,
      deviceInfo,
      success
    );

    res.json({
      success: true,
      data: { tracked: true }
    });
  } catch (error) {
    console.error('Track login error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Check if IP should be blocked
exports.checkIP = async (req, res) => {
  try {
    const ipAddress = req.params.ip || req.ip;

    const shouldBlock = await AI_SecurityService.shouldBlockIP(ipAddress);

    res.json({
      success: true,
      data: { blocked: shouldBlock }
    });
  } catch (error) {
    console.error('Check IP error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get user risk score
exports.getUserRiskScore = async (req, res) => {
  try {
    const { userId } = req.params;

    const riskScore = await AI_SecurityService.getUserRiskScore(userId);

    res.json({
      success: true,
      data: { userId, riskScore }
    });
  } catch (error) {
    console.error('Get user risk score error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get alerts for admin review
exports.getAlerts = async (req, res) => {
  try {
    const { status, severity, alertType, limit = 50 } = req.query;

    const alerts = await AI_SecurityService.getAlertsForReview({
      status,
      severity,
      alertType,
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: alerts,
      count: alerts.length
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get single alert
exports.getAlert = async (req, res) => {
  try {
    const { alertId } = req.params;

    const alert = await AI_SecurityAlerts.findById(alertId);

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    console.error('Get alert error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update alert status
exports.updateAlertStatus = async (req, res) => {
  try {
    const { alertId } = req.params;
    const { status, notes } = req.body;
    const reviewedBy = req.user.id;

    const alert = await AI_SecurityService.updateAlertStatus(
      alertId,
      status,
      reviewedBy,
      notes
    );

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    console.error('Update alert status error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Take action on alert
exports.takeAction = async (req, res) => {
  try {
    const { alertId } = req.params;
    const { action, notes } = req.body;
    const takenBy = req.user.id;

    const alert = await AI_SecurityService.takeAction(
      alertId,
      action,
      takenBy,
      notes
    );

    res.json({
      success: true,
      data: alert
    });
  } catch (error) {
    console.error('Take action error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get security dashboard stats
exports.getDashboardStats = async (req, res) => {
  try {
    const stats = await AI_SecurityService.getDashboardStats();

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Detect abnormal payment
exports.detectAbnormalPayment = async (req, res) => {
  try {
    const { userId, paymentData } = req.body;

    const alerts = await AI_SecurityService.detectAbnormalPayment(userId, paymentData);

    res.json({
      success: true,
      data: { alerts }
    });
  } catch (error) {
    console.error('Detect abnormal payment error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Check rapid signup
exports.checkRapidSignup = async (req, res) => {
  try {
    const { email } = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || 'unknown';

    const shouldBlock = await AI_SecurityService.detectRapidSignup(ipAddress, email);

    res.json({
      success: true,
      data: { blocked: shouldBlock }
    });
  } catch (error) {
    console.error('Check rapid signup error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get alerts by user
exports.getUserAlerts = async (req, res) => {
  try {
    const { userId } = req.params;

    const alerts = await AI_SecurityAlerts.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    console.error('Get user alerts error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get alerts by IP
exports.getIPAlerts = async (req, res) => {
  try {
    const { ip } = req.params;

    const alerts = await AI_SecurityAlerts.find({ ipAddress: ip })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    console.error('Get IP alerts error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get critical alerts
exports.getCriticalAlerts = async (req, res) => {
  try {
    const alerts = await AI_SecurityAlerts.find({
      severity: 'critical',
      status: 'new'
    })
    .sort({ riskScore: -1, createdAt: -1 })
    .limit(10);

    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    console.error('Get critical alerts error:', error);
    res.status(500).json({ error: error.message });
  }
};
