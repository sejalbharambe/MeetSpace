const mongoose = require('mongoose');

const AI_SecurityAlertsSchema = new mongoose.Schema({
  // User involved (if applicable)
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  userEmail: String,
  userName: String,
  
  // Alert classification
  alertType: {
    type: String,
    enum: [
      'failed-login',
      'brute-force',
      'suspicious-ip',
      'ip-switching',
      'abnormal-payment',
      'rapid-signup',
      'session-hijack',
      'unusual-activity',
      'data-breach-attempt',
      'api-abuse',
      'spam-detection',
      'account-takeover',
      'privilege-escalation'
    ],
    required: true
  },
  
  // Severity
  severity: {
    type: String,
    enum: ['info', 'low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  
  // Risk assessment
  riskScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  
  // Network information
  ipAddress: String,
  ipLocation: {
    country: String,
    city: String,
    region: String,
    isp: String,
    isVPN: Boolean,
    isProxy: Boolean,
    isTor: Boolean
  },
  previousIPs: [String],
  
  // Device information
  deviceInfo: {
    userAgent: String,
    browser: String,
    os: String,
    device: String,
    fingerprint: String
  },
  
  // Alert details
  description: String,
  details: mongoose.Schema.Types.Mixed,
  
  // Related events
  relatedEvents: [{
    eventType: String,
    timestamp: Date,
    details: String
  }],
  eventCount: {
    type: Number,
    default: 1
  },
  
  // Time tracking
  firstOccurrence: {
    type: Date,
    default: Date.now
  },
  lastOccurrence: {
    type: Date,
    default: Date.now
  },
  
  // Status
  status: {
    type: String,
    enum: ['new', 'investigating', 'resolved', 'false-positive', 'escalated'],
    default: 'new'
  },
  
  // Admin review
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: Date,
  reviewNotes: String,
  
  // Actions taken
  actionsTaken: [{
    action: {
      type: String,
      enum: [
        'none',
        'user-warned',
        'user-blocked',
        'ip-blocked',
        'password-reset-required',
        'session-terminated',
        'account-locked',
        'admin-notified'
      ]
    },
    takenBy: mongoose.Schema.Types.ObjectId,
    takenAt: {
      type: Date,
      default: Date.now
    },
    notes: String
  }],
  
  // Auto-response
  autoResponded: {
    type: Boolean,
    default: false
  },
  autoResponseAction: String,
  
  // Flags
  flaggedForAdmin: {
    type: Boolean,
    default: false
  },
  requiresImmediateAction: {
    type: Boolean,
    default: false
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
AI_SecurityAlertsSchema.index({ userId: 1 });
AI_SecurityAlertsSchema.index({ alertType: 1 });
AI_SecurityAlertsSchema.index({ severity: 1 });
AI_SecurityAlertsSchema.index({ riskScore: -1 });
AI_SecurityAlertsSchema.index({ status: 1 });
AI_SecurityAlertsSchema.index({ ipAddress: 1 });
AI_SecurityAlertsSchema.index({ createdAt: -1 });
AI_SecurityAlertsSchema.index({ flaggedForAdmin: 1, status: 1 });

// Static method to check if IP should be blocked
AI_SecurityAlertsSchema.statics.shouldBlockIP = async function(ipAddress) {
  const recentAlerts = await this.countDocuments({
    ipAddress,
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    severity: { $in: ['high', 'critical'] }
  });
  return recentAlerts >= 5;
};

// Static method to get user risk score
AI_SecurityAlertsSchema.statics.getUserRiskScore = async function(userId) {
  const alerts = await this.find({
    userId,
    createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
  });
  
  if (alerts.length === 0) return 0;
  
  const severityWeights = {
    info: 1,
    low: 2,
    medium: 5,
    high: 10,
    critical: 20
  };
  
  const totalWeight = alerts.reduce((sum, alert) => 
    sum + severityWeights[alert.severity], 0);
  
  return Math.min(100, totalWeight);
};

module.exports = mongoose.model('AI_SecurityAlerts', AI_SecurityAlertsSchema);
