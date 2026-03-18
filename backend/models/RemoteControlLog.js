const mongoose = require('mongoose');

const remoteControlLogSchema = new mongoose.Schema({
  meetingId: {
    type: String,
    required: true,
    index: true
  },
  hostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  hostName: {
    type: String,
    required: true
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  targetUserName: {
    type: String,
    required: true
  },
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'denied', 'terminated', 'expired'],
    default: 'pending'
  },
  controlMode: {
    type: String,
    enum: ['full', 'mouse-only', 'view-only'],
    default: 'full'
  },
  permissions: {
    mouse: { type: Boolean, default: true },
    keyboard: { type: Boolean, default: true },
    fileTransfer: { type: Boolean, default: false }
  },
  requestedAt: {
    type: Date,
    default: Date.now
  },
  startedAt: {
    type: Date
  },
  endedAt: {
    type: Date
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  maxDuration: {
    type: Number, // in seconds, default 10 minutes
    default: 600
  },
  terminatedBy: {
    type: String,
    enum: ['host', 'participant', 'timeout', 'disconnect', 'meeting-end', null],
    default: null
  },
  terminationReason: {
    type: String
  },
  hostIpAddress: {
    type: String
  },
  targetIpAddress: {
    type: String
  },
  hostDevice: {
    type: String
  },
  targetDevice: {
    type: String
  },
  qualityMetrics: {
    latency: { type: Number, default: 0 },
    packetsLost: { type: Number, default: 0 },
    quality: { type: String, enum: ['excellent', 'good', 'fair', 'poor'], default: 'good' }
  },
  events: [{
    type: { type: String },
    timestamp: { type: Date, default: Date.now },
    details: { type: mongoose.Schema.Types.Mixed }
  }]
}, {
  timestamps: true
});

// Indexes for efficient queries
remoteControlLogSchema.index({ meetingId: 1, status: 1 });
remoteControlLogSchema.index({ hostId: 1, createdAt: -1 });
remoteControlLogSchema.index({ targetUserId: 1, createdAt: -1 });
remoteControlLogSchema.index({ sessionId: 1 });

// Calculate duration on save
remoteControlLogSchema.pre('save', function(next) {
  if (this.startedAt && this.endedAt) {
    this.duration = Math.round((this.endedAt - this.startedAt) / 1000);
  }
  next();
});

// Static method to get active sessions for a meeting
remoteControlLogSchema.statics.getActiveSessions = function(meetingId) {
  return this.find({ meetingId, status: 'active' });
};

// Static method to terminate all sessions for a meeting
remoteControlLogSchema.statics.terminateAllForMeeting = async function(meetingId, reason = 'meeting-end') {
  return this.updateMany(
    { meetingId, status: { $in: ['pending', 'active'] } },
    { 
      $set: { 
        status: 'terminated', 
        terminatedBy: reason,
        endedAt: new Date()
      }
    }
  );
};

module.exports = mongoose.model('RemoteControlLog', remoteControlLogSchema);
