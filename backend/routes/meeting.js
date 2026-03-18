const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const Meeting = require('../models/Meeting');
const { auth } = require('../middleware/auth');

// Generate meeting ID
function generateMeetingId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  let id = '';
  for (let i = 0; i < 3; i++) {
    if (i > 0) id += '-';
    for (let j = 0; j < 4; j++) {
      id += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return id;
}

// Create meeting
router.post('/create', auth, async (req, res) => {
  try {
    const { title, scheduled, scheduledTime } = req.body;
    
    const meetingId = generateMeetingId();
    
    const meeting = new Meeting({
      meetingId,
      title: title || 'Untitled Meeting',
      hostId: req.user.userId,
      hostName: req.user.name || 'Host',
      scheduled: scheduled || false,
      scheduledTime: scheduledTime ? new Date(scheduledTime) : null,
      status: 'waiting',
      participants: [],
      createdAt: new Date()
    });

    await meeting.save();

    res.status(201).json({
      success: true,
      message: 'Meeting created successfully',
      meeting: {
        id: meeting._id,
        meetingId: meeting.meetingId,
        title: meeting.title,
        hostId: meeting.hostId,
        status: meeting.status,
        createdAt: meeting.createdAt
      }
    });
  } catch (error) {
    console.error('Create meeting error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to create meeting' 
    });
  }
});

// Join meeting
router.post('/join/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    let meeting = await Meeting.findOne({ meetingId });
    
    if (!meeting) {
      // Auto-create meeting if it doesn't exist
      meeting = new Meeting({
        meetingId,
        title: 'Meeting',
        hostId: req.user.userId,
        hostName: req.user.name || 'Host',
        status: 'active',
        participants: [],
        createdAt: new Date(),
        startedAt: new Date()
      });
    }

    // Add participant if not already in
    const participantExists = meeting.participants.some(
      p => p.odId?.toString() === req.user.userId
    );
    
    if (!participantExists) {
      meeting.participants.push({
        odId: req.user.userId,
        name: req.user.name || 'User',
        joinedAt: new Date()
      });
    }

    if (meeting.status === 'waiting') {
      meeting.status = 'active';
      meeting.startedAt = new Date();
    }

    await meeting.save();

    res.json({
      success: true,
      message: 'Joined meeting successfully',
      meeting: {
        id: meeting._id,
        meetingId: meeting.meetingId,
        title: meeting.title,
        hostId: meeting.hostId,
        status: meeting.status,
        participants: meeting.participants,
        createdAt: meeting.createdAt
      }
    });
  } catch (error) {
    console.error('Join meeting error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to join meeting' 
    });
  }
});

// Leave meeting
router.post('/leave/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const meeting = await Meeting.findOne({ meetingId });
    
    if (!meeting) {
      return res.status(404).json({ 
        success: false, 
        message: 'Meeting not found' 
      });
    }

    // Remove participant
    meeting.participants = meeting.participants.filter(
      p => p.userId?.toString() !== req.user.userId
    );

    // If host leaves or no participants, end meeting
    if (meeting.hostId.toString() === req.user.userId || meeting.participants.length === 0) {
      meeting.status = 'ended';
      meeting.endedAt = new Date();
    }

    await meeting.save();

    res.json({
      success: true,
      message: 'Left meeting successfully'
    });
  } catch (error) {
    console.error('Leave meeting error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to leave meeting' 
    });
  }
});

// End meeting
router.post('/end/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const meeting = await Meeting.findOne({ meetingId });
    
    if (!meeting) {
      return res.status(404).json({ 
        success: false, 
        message: 'Meeting not found' 
      });
    }

    // Only host can end meeting
    if (meeting.hostId.toString() !== req.user.userId && req.user.role !== 'admin' && req.user.role !== 'super-admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only host can end the meeting' 
      });
    }

    meeting.status = 'ended';
    meeting.endedAt = new Date();
    
    // Calculate duration
    if (meeting.startedAt) {
      meeting.duration = Math.round((meeting.endedAt - meeting.startedAt) / 1000 / 60);
    }

    await meeting.save();

    res.json({
      success: true,
      message: 'Meeting ended successfully',
      meeting: {
        id: meeting._id,
        meetingId: meeting.meetingId,
        duration: meeting.duration
      }
    });
  } catch (error) {
    console.error('End meeting error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to end meeting' 
    });
  }
});

// Get meeting details
router.get('/:meetingId', auth, async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const meeting = await Meeting.findOne({ meetingId });
    
    if (!meeting) {
      return res.status(404).json({ 
        success: false, 
        message: 'Meeting not found' 
      });
    }

    res.json({
      success: true,
      meeting: {
        id: meeting._id,
        meetingId: meeting.meetingId,
        title: meeting.title,
        hostId: meeting.hostId,
        hostName: meeting.hostName,
        status: meeting.status,
        participants: meeting.participants,
        duration: meeting.duration,
        createdAt: meeting.createdAt,
        startedAt: meeting.startedAt,
        endedAt: meeting.endedAt
      }
    });
  } catch (error) {
    console.error('Get meeting error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get meeting' 
    });
  }
});

// Get user's meetings
router.get('/', auth, async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [
        { hostId: req.user.userId },
        { 'participants.userId': req.user.userId }
      ]
    })
    .sort({ createdAt: -1 })
    .limit(50);

    res.json({
      success: true,
      meetings: meetings.map(m => ({
        id: m._id,
        meetingId: m.meetingId,
        title: m.title,
        hostId: m.hostId,
        hostName: m.hostName,
        status: m.status,
        participantCount: m.participants.length,
        duration: m.duration,
        createdAt: m.createdAt
      }))
    });
  } catch (error) {
    console.error('Get meetings error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get meetings' 
    });
  }
});

module.exports = router;
