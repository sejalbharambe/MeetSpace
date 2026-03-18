const AI_SecurityAlerts = require('../models/AI_SecurityAlerts');
const User = require('../models/User');

class AI_SecurityService {
  constructor() {
    this.loginAttempts = new Map(); // In-memory tracking, use Redis in production
    this.ipHistory = new Map();
    this.thresholds = {
      maxFailedLogins: 5,
      maxLoginAttemptsPerMinute: 10,
      suspiciousIPSwitchCount: 3,
      rapidSignupThreshold: 5, // signups per minute from same IP
      riskScoreThreshold: 70
    };
  }

  // Track and detect failed login attempts
  async trackLoginAttempt(email, ipAddress, deviceInfo, success) {
    const key = `${email}:${ipAddress}`;
    const now = Date.now();

    if (!this.loginAttempts.has(key)) {
      this.loginAttempts.set(key, { attempts: [], failures: 0 });
    }

    const record = this.loginAttempts.get(key);
    record.attempts.push({ time: now, success });

    // Clean old attempts (older than 15 minutes)
    record.attempts = record.attempts.filter(a => now - a.time < 15 * 60 * 1000);

    if (!success) {
      record.failures++;

      // Check for brute force
      if (record.failures >= this.thresholds.maxFailedLogins) {
        await this.createAlert({
          userEmail: email,
          alertType: 'brute-force',
          severity: 'high',
          riskScore: 85,
          ipAddress,
          deviceInfo,
          description: `${record.failures} failed login attempts detected`,
          details: { attempts: record.failures, timeWindow: '15 minutes' }
        });
      } else if (record.failures >= 3) {
        await this.createAlert({
          userEmail: email,
          alertType: 'failed-login',
          severity: 'medium',
          riskScore: 50,
          ipAddress,
          deviceInfo,
          description: `Multiple failed login attempts (${record.failures})`,
          details: { attempts: record.failures }
        });
      }
    } else {
      // Successful login - reset failures but track IP
      record.failures = 0;
      await this.trackIPHistory(email, ipAddress);
    }

    this.loginAttempts.set(key, record);
    return record;
  }

  // Track IP history for suspicious IP switching detection
  async trackIPHistory(email, ipAddress) {
    const user = await User.findOne({ email });
    if (!user) return;

    const key = user._id.toString();
    const now = Date.now();

    if (!this.ipHistory.has(key)) {
      this.ipHistory.set(key, []);
    }

    const history = this.ipHistory.get(key);
    
    // Check if this is a new IP
    const recentIPs = history.filter(h => now - h.time < 24 * 60 * 60 * 1000);
    const uniqueIPs = new Set(recentIPs.map(h => h.ip));

    if (!uniqueIPs.has(ipAddress)) {
      uniqueIPs.add(ipAddress);
      history.push({ ip: ipAddress, time: now });

      // Check for suspicious IP switching
      if (uniqueIPs.size >= this.thresholds.suspiciousIPSwitchCount) {
        await this.createAlert({
          userId: user._id,
          userEmail: email,
          userName: user.name,
          alertType: 'ip-switching',
          severity: 'medium',
          riskScore: 60,
          ipAddress,
          previousIPs: Array.from(uniqueIPs),
          description: `User logged in from ${uniqueIPs.size} different IPs in 24 hours`,
          details: { uniqueIPCount: uniqueIPs.size, ips: Array.from(uniqueIPs) }
        });
      }
    }

    this.ipHistory.set(key, history.slice(-20)); // Keep last 20 entries
  }

  // Detect abnormal payment behavior
  async detectAbnormalPayment(userId, paymentData) {
    const user = await User.findById(userId);
    if (!user) return null;

    const alerts = [];

    // Check for multiple failed payments
    if (paymentData.failedAttempts >= 3) {
      alerts.push(await this.createAlert({
        userId,
        userEmail: user.email,
        userName: user.name,
        alertType: 'abnormal-payment',
        severity: 'high',
        riskScore: 75,
        ipAddress: paymentData.ipAddress,
        description: `${paymentData.failedAttempts} failed payment attempts`,
        details: paymentData
      }));
    }

    // Check for unusual payment amount
    if (paymentData.amount > 10000) {
      alerts.push(await this.createAlert({
        userId,
        userEmail: user.email,
        userName: user.name,
        alertType: 'abnormal-payment',
        severity: 'medium',
        riskScore: 50,
        ipAddress: paymentData.ipAddress,
        description: `High value payment: ₹${paymentData.amount}`,
        details: paymentData
      }));
    }

    return alerts;
  }

  // Detect rapid account creation (potential spam)
  async detectRapidSignup(ipAddress, email) {
    const key = `signup:${ipAddress}`;
    const now = Date.now();

    if (!this.loginAttempts.has(key)) {
      this.loginAttempts.set(key, { signups: [] });
    }

    const record = this.loginAttempts.get(key);
    record.signups.push({ time: now, email });

    // Clean old signups (older than 10 minutes)
    record.signups = record.signups.filter(s => now - s.time < 10 * 60 * 1000);

    if (record.signups.length >= this.thresholds.rapidSignupThreshold) {
      await this.createAlert({
        userEmail: email,
        alertType: 'rapid-signup',
        severity: 'high',
        riskScore: 80,
        ipAddress,
        description: `${record.signups.length} signups from same IP in 10 minutes`,
        details: { signupCount: record.signups.length, emails: record.signups.map(s => s.email) },
        requiresImmediateAction: true
      });
      return true; // Block signup
    }

    this.loginAttempts.set(key, record);
    return false;
  }

  // Create security alert
  async createAlert(alertData) {
    try {
      // Check for existing similar alert
      const existingAlert = await AI_SecurityAlerts.findOne({
        alertType: alertData.alertType,
        ipAddress: alertData.ipAddress,
        status: 'new',
        createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) } // Within last hour
      });

      if (existingAlert) {
        // Update existing alert
        existingAlert.eventCount++;
        existingAlert.lastOccurrence = new Date();
        existingAlert.relatedEvents.push({
          eventType: alertData.alertType,
          timestamp: new Date(),
          details: alertData.description
        });
        if (alertData.riskScore > existingAlert.riskScore) {
          existingAlert.riskScore = alertData.riskScore;
          existingAlert.severity = alertData.severity;
        }
        await existingAlert.save();
        return existingAlert;
      }

      // Create new alert
      const alert = await AI_SecurityAlerts.create({
        ...alertData,
        flaggedForAdmin: alertData.riskScore >= this.thresholds.riskScoreThreshold,
        requiresImmediateAction: alertData.severity === 'critical' || alertData.riskScore >= 90,
        deviceInfo: alertData.deviceInfo ? {
          userAgent: alertData.deviceInfo.userAgent,
          browser: this.parseBrowser(alertData.deviceInfo.userAgent),
          os: this.parseOS(alertData.deviceInfo.userAgent),
          device: this.parseDevice(alertData.deviceInfo.userAgent)
        } : undefined
      });

      // Auto-respond for critical alerts
      if (alert.riskScore >= 90) {
        await this.autoRespond(alert);
      }

      return alert;
    } catch (error) {
      console.error('Create alert error:', error);
      throw error;
    }
  }

  // Auto-respond to critical alerts
  async autoRespond(alert) {
    const actions = [];

    if (alert.alertType === 'brute-force') {
      actions.push({
        action: 'ip-blocked',
        takenAt: new Date(),
        notes: 'Auto-blocked due to brute force detection'
      });
      alert.autoResponded = true;
      alert.autoResponseAction = 'ip-blocked';
    }

    if (alert.alertType === 'rapid-signup') {
      actions.push({
        action: 'ip-blocked',
        takenAt: new Date(),
        notes: 'Auto-blocked due to rapid signup detection'
      });
      alert.autoResponded = true;
      alert.autoResponseAction = 'ip-blocked';
    }

    if (actions.length > 0) {
      alert.actionsTaken = actions;
      await alert.save();
    }
  }

  // Check if IP should be blocked
  async shouldBlockIP(ipAddress) {
    return AI_SecurityAlerts.shouldBlockIP(ipAddress);
  }

  // Get user risk score
  async getUserRiskScore(userId) {
    return AI_SecurityAlerts.getUserRiskScore(userId);
  }

  // Get alerts for admin review
  async getAlertsForReview(filters = {}) {
    const query = { flaggedForAdmin: true };
    
    if (filters.status) query.status = filters.status;
    if (filters.severity) query.severity = filters.severity;
    if (filters.alertType) query.alertType = filters.alertType;

    return AI_SecurityAlerts.find(query)
      .sort({ riskScore: -1, createdAt: -1 })
      .limit(filters.limit || 50);
  }

  // Update alert status
  async updateAlertStatus(alertId, status, reviewedBy, notes) {
    return AI_SecurityAlerts.findByIdAndUpdate(alertId, {
      status,
      reviewedBy,
      reviewedAt: new Date(),
      reviewNotes: notes
    }, { new: true });
  }

  // Take action on alert
  async takeAction(alertId, action, takenBy, notes) {
    const alert = await AI_SecurityAlerts.findById(alertId);
    if (!alert) throw new Error('Alert not found');

    alert.actionsTaken.push({
      action,
      takenBy,
      takenAt: new Date(),
      notes
    });

    if (action === 'user-blocked' && alert.userId) {
      await User.findByIdAndUpdate(alert.userId, { status: 'blocked' });
    }

    alert.status = 'resolved';
    await alert.save();
    return alert;
  }

  // Get security dashboard stats
  async getDashboardStats() {
    const now = new Date();
    const last24h = new Date(now - 24 * 60 * 60 * 1000);
    const last7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [
      total24h,
      totalWeek,
      critical,
      pending,
      bySeverity,
      byType
    ] = await Promise.all([
      AI_SecurityAlerts.countDocuments({ createdAt: { $gte: last24h } }),
      AI_SecurityAlerts.countDocuments({ createdAt: { $gte: last7d } }),
      AI_SecurityAlerts.countDocuments({ severity: 'critical', status: 'new' }),
      AI_SecurityAlerts.countDocuments({ status: 'new', flaggedForAdmin: true }),
      AI_SecurityAlerts.aggregate([
        { $match: { createdAt: { $gte: last7d } } },
        { $group: { _id: '$severity', count: { $sum: 1 } } }
      ]),
      AI_SecurityAlerts.aggregate([
        { $match: { createdAt: { $gte: last7d } } },
        { $group: { _id: '$alertType', count: { $sum: 1 } } }
      ])
    ]);

    return {
      alertsLast24h: total24h,
      alertsLastWeek: totalWeek,
      criticalAlerts: critical,
      pendingReview: pending,
      bySeverity: bySeverity.reduce((acc, s) => ({ ...acc, [s._id]: s.count }), {}),
      byType: byType.reduce((acc, t) => ({ ...acc, [t._id]: t.count }), {})
    };
  }

  // Helper methods for parsing user agent
  parseBrowser(userAgent) {
    if (!userAgent) return 'Unknown';
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Other';
  }

  parseOS(userAgent) {
    if (!userAgent) return 'Unknown';
    if (userAgent.includes('Windows')) return 'Windows';
    if (userAgent.includes('Mac')) return 'macOS';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iOS')) return 'iOS';
    return 'Other';
  }

  parseDevice(userAgent) {
    if (!userAgent) return 'Unknown';
    if (userAgent.includes('Mobile')) return 'Mobile';
    if (userAgent.includes('Tablet')) return 'Tablet';
    return 'Desktop';
  }
}

module.exports = new AI_SecurityService();
