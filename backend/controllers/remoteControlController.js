const RemoteControlLog = require('../models/RemoteControlLog');
const Meeting = require('../models/Meeting');
const crypto = require('crypto');

// Generate unique session ID
const generateSessionId = () => {
  return `RC-${crypto.randomBytes(8).toString('hex')}-${Date.now()}`;
};

// Request remote control
exports.requestControl = async (req, res) => {
  try {
    const { meetingId, targetUserId, targetUserName, controlMode, permissions } = req.body;
    const hostId = req.user.id;
    const hostName = req.user.name;

    // Verify meeting exists and user is host
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (meeting.hostId.toString() !== hostId) {
      return res.status(403).json({ error: 'Only host can request remote control' });
    }

    // Check if there's already an active session with this target
    const existingSession = await RemoteControlLog.findOne({
      meetingId,
      targetUserId,
      status: { $in: ['pending', 'active'] }
    });

    if (existingSession) {
      return res.status(400).json({ 
        error: 'A control session already exists with this participant',
        sessionId: existingSession.sessionId
      });
    }

    // Create new control request
    const sessionId = generateSessionId();
    const controlLog = new RemoteControlLog({
      meetingId,
      hostId,
      hostName,
      targetUserId,
      targetUserName,
      sessionId,
      status: 'pending',
      controlMode: controlMode || 'full',
      permissions: {
        mouse: permissions?.mouse !== false,
        keyboard: permissions?.keyboard !== false,
        fileTransfer: permissions?.fileTransfer === true
      },
      hostIpAddress: req.ip,
      hostDevice: req.headers['user-agent'],
      events: [{
        type: 'request_sent',
        timestamp: new Date(),
        details: { controlMode, permissions }
      }]
    });

    await controlLog.save();

    res.json({
      success: true,
      sessionId,
      message: 'Control request sent to participant'
    });

  } catch (error) {
    console.error('Request control error:', error);
    res.status(500).json({ error: 'Failed to request control' });
  }
};

// Respond to control request (accept/deny)
exports.respondToRequest = async (req, res) => {
  try {
    const { sessionId, accepted } = req.body;
    const userId = req.user.id;

    const controlLog = await RemoteControlLog.findOne({ sessionId });
    if (!controlLog) {
      return res.status(404).json({ error: 'Control session not found' });
    }

    if (controlLog.targetUserId.toString() !== userId) {
      return res.status(403).json({ error: 'Not authorized to respond to this request' });
    }

    if (controlLog.status !== 'pending') {
      return res.status(400).json({ error: 'Request has already been processed' });
    }

    if (accepted) {
      controlLog.status = 'active';
      controlLog.startedAt = new Date();
      controlLog.targetIpAddress = req.ip;
      controlLog.targetDevice = req.headers['user-agent'];
      controlLog.events.push({
        type: 'request_accepted',
        timestamp: new Date(),
        details: { acceptedBy: req.user.name }
      });
    } else {
      controlLog.status = 'denied';
      controlLog.endedAt = new Date();
      controlLog.terminatedBy = 'participant';
      controlLog.terminationReason = 'Request denied by participant';
      controlLog.events.push({
        type: 'request_denied',
        timestamp: new Date(),
        details: { deniedBy: req.user.name }
      });
    }

    await controlLog.save();

    res.json({
      success: true,
      accepted,
      sessionId,
      status: controlLog.status
    });

  } catch (error) {
    console.error('Respond to request error:', error);
    res.status(500).json({ error: 'Failed to process response' });
  }
};

// Stop remote control
exports.stopControl = async (req, res) => {
  try {
    const { sessionId, reason } = req.body;
    const userId = req.user.id;

    const controlLog = await RemoteControlLog.findOne({ sessionId });
    if (!controlLog) {
      return res.status(404).json({ error: 'Control session not found' });
    }

    // Check if user is host or target
    const isHost = controlLog.hostId.toString() === userId;
    const isTarget = controlLog.targetUserId.toString() === userId;

    if (!isHost && !isTarget) {
      return res.status(403).json({ error: 'Not authorized to stop this session' });
    }

    if (controlLog.status !== 'active') {
      return res.status(400).json({ error: 'Session is not active' });
    }

    controlLog.status = 'terminated';
    controlLog.endedAt = new Date();
    controlLog.terminatedBy = isHost ? 'host' : 'participant';
    controlLog.terminationReason = reason || 'Manually stopped';
    controlLog.events.push({
      type: 'control_stopped',
      timestamp: new Date(),
      details: { 
        stoppedBy: isHost ? 'host' : 'participant',
        reason 
      }
    });

    await controlLog.save();

    res.json({
      success: true,
      message: 'Control session terminated',
      duration: controlLog.duration
    });

  } catch (error) {
    console.error('Stop control error:', error);
    res.status(500).json({ error: 'Failed to stop control' });
  }
};

// Get active session
exports.getActiveSession = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    // Find active sessions where user is host or target
    const session = await RemoteControlLog.findOne({
      meetingId,
      status: 'active',
      $or: [
        { hostId: userId },
        { targetUserId: userId }
      ]
    });

    if (!session) {
      return res.json({ active: false });
    }

    // Calculate remaining time
    const elapsed = (Date.now() - session.startedAt.getTime()) / 1000;
    const remaining = Math.max(0, session.maxDuration - elapsed);

    res.json({
      active: true,
      sessionId: session.sessionId,
      isHost: session.hostId.toString() === userId,
      isTarget: session.targetUserId.toString() === userId,
      hostName: session.hostName,
      targetUserName: session.targetUserName,
      controlMode: session.controlMode,
      permissions: session.permissions,
      startedAt: session.startedAt,
      remainingTime: Math.round(remaining),
      qualityMetrics: session.qualityMetrics
    });

  } catch (error) {
    console.error('Get active session error:', error);
    res.status(500).json({ error: 'Failed to get active session' });
  }
};

// Get pending requests for a user
exports.getPendingRequests = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    const requests = await RemoteControlLog.find({
      meetingId,
      targetUserId: userId,
      status: 'pending'
    }).select('sessionId hostName controlMode permissions requestedAt');

    res.json({ requests });

  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ error: 'Failed to get pending requests' });
  }
};

// Update control mode
exports.updateControlMode = async (req, res) => {
  try {
    const { sessionId, controlMode, permissions } = req.body;
    const userId = req.user.id;

    const controlLog = await RemoteControlLog.findOne({ sessionId });
    if (!controlLog) {
      return res.status(404).json({ error: 'Control session not found' });
    }

    // Only target user can update permissions
    if (controlLog.targetUserId.toString() !== userId) {
      return res.status(403).json({ error: 'Only participant can update permissions' });
    }

    if (controlMode) {
      controlLog.controlMode = controlMode;
    }

    if (permissions) {
      controlLog.permissions = {
        ...controlLog.permissions,
        ...permissions
      };
    }

    controlLog.events.push({
      type: 'permissions_updated',
      timestamp: new Date(),
      details: { controlMode, permissions }
    });

    await controlLog.save();

    res.json({
      success: true,
      controlMode: controlLog.controlMode,
      permissions: controlLog.permissions
    });

  } catch (error) {
    console.error('Update control mode error:', error);
    res.status(500).json({ error: 'Failed to update control mode' });
  }
};

// Update quality metrics
exports.updateQualityMetrics = async (req, res) => {
  try {
    const { sessionId, latency, packetsLost } = req.body;

    const controlLog = await RemoteControlLog.findOne({ sessionId, status: 'active' });
    if (!controlLog) {
      return res.status(404).json({ error: 'Active session not found' });
    }

    // Determine quality based on latency
    let quality = 'excellent';
    if (latency > 300) quality = 'poor';
    else if (latency > 150) quality = 'fair';
    else if (latency > 50) quality = 'good';

    controlLog.qualityMetrics = {
      latency,
      packetsLost,
      quality
    };

    await controlLog.save();

    res.json({ success: true, quality });

  } catch (error) {
    console.error('Update quality metrics error:', error);
    res.status(500).json({ error: 'Failed to update metrics' });
  }
};

// Extend session time
exports.extendSession = async (req, res) => {
  try {
    const { sessionId, extraMinutes } = req.body;
    const userId = req.user.id;

    const controlLog = await RemoteControlLog.findOne({ sessionId });
    if (!controlLog) {
      return res.status(404).json({ error: 'Control session not found' });
    }

    // Only host can extend session
    if (controlLog.hostId.toString() !== userId) {
      return res.status(403).json({ error: 'Only host can extend session' });
    }

    // Max extension 30 minutes total
    const maxAllowed = 1800; // 30 minutes
    const newDuration = controlLog.maxDuration + (extraMinutes * 60);
    
    if (newDuration > maxAllowed) {
      return res.status(400).json({ error: 'Maximum session duration is 30 minutes' });
    }

    controlLog.maxDuration = newDuration;
    controlLog.events.push({
      type: 'session_extended',
      timestamp: new Date(),
      details: { extraMinutes, newMaxDuration: newDuration }
    });

    await controlLog.save();

    res.json({
      success: true,
      maxDuration: controlLog.maxDuration
    });

  } catch (error) {
    console.error('Extend session error:', error);
    res.status(500).json({ error: 'Failed to extend session' });
  }
};

// Get session logs for a meeting
exports.getMeetingLogs = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const userId = req.user.id;

    // Verify user is host
    const meeting = await Meeting.findOne({ meetingId });
    if (!meeting || meeting.hostId.toString() !== userId) {
      return res.status(403).json({ error: 'Only host can view control logs' });
    }

    const logs = await RemoteControlLog.find({ meetingId })
      .sort({ createdAt: -1 })
      .select('-events');

    res.json({ logs });

  } catch (error) {
    console.error('Get meeting logs error:', error);
    res.status(500).json({ error: 'Failed to get logs' });
  }
};

// Admin: Get all logs
exports.getAllLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, meetingId } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (meetingId) filter.meetingId = meetingId;

    const logs = await RemoteControlLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('hostId', 'name email')
      .populate('targetUserId', 'name email');

    const total = await RemoteControlLog.countDocuments(filter);

    res.json({
      logs,
      total,
      pages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });

  } catch (error) {
    console.error('Get all logs error:', error);
    res.status(500).json({ error: 'Failed to get logs' });
  }
};

// Check for expired sessions and terminate them
exports.cleanupExpiredSessions = async () => {
  try {
    const activeSessions = await RemoteControlLog.find({ status: 'active' });
    
    for (const session of activeSessions) {
      const elapsed = (Date.now() - session.startedAt.getTime()) / 1000;
      
      if (elapsed >= session.maxDuration) {
        session.status = 'expired';
        session.endedAt = new Date();
        session.terminatedBy = 'timeout';
        session.terminationReason = 'Session time limit exceeded';
        session.events.push({
          type: 'session_expired',
          timestamp: new Date(),
          details: { duration: elapsed }
        });
        await session.save();
        
        console.log(`Expired control session: ${session.sessionId}`);
      }
    }
  } catch (error) {
    console.error('Cleanup expired sessions error:', error);
  }
};

// Run cleanup every minute
setInterval(exports.cleanupExpiredSessions, 60000);
