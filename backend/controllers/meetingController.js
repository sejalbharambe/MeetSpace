const Meeting = require('../models/Meeting');
const User = require('../models/User');

// Generate meeting ID
const generateMeetingId = () => {
  const nums = '0123456789';
  let id = 'MS-';
  for (let i = 0; i < 4; i++) id += nums[Math.floor(Math.random() * nums.length)];
  id += '-';
  for (let i = 0; i < 4; i++) id += nums[Math.floor(Math.random() * nums.length)];
  return id;
};

// Create meeting
exports.createMeeting = async (req, res) => {
  try {
    const { title, type, scheduledAt, settings } = req.body;
    
    const meetingId = generateMeetingId();
    
    const meeting = await Meeting.create({
      meetingId,
      title: title || 'MeetSpace Meeting',
      host: req.user._id,
      type: type || 'instant',
      status: 'scheduled',
      scheduledAt: scheduledAt || new Date(),
      settings: settings || {},
      participants: [{
        user: req.user._id,
        name: req.user.name,
        email: req.user.email,
        joinedAt: new Date()
      }]
    });
    
    await User.findByIdAndUpdate(req.user._id, { 
      $inc: { meetingsHosted: 1, totalMeetings: 1 } 
    });
    
    res.status(201).json({ meeting });
  } catch (error) {
    console.error('Create meeting error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Join meeting
exports.joinMeeting = async (req, res) => {
  try {
    const meetingId = req.params.meetingId || req.body.meetingId;
    
    const meeting = await Meeting.findOne({ meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    if (meeting.status === 'completed') {
      return res.status(400).json({ error: 'Meeting has ended' });
    }
    
    const isParticipant = meeting.participants.some(
      p => p.user?.toString() === req.user._id.toString()
    );
    
    if (!isParticipant) {
      meeting.participants.push({
        user: req.user._id,
        name: req.user.name,
        email: req.user.email,
        joinedAt: new Date()
      });
      await meeting.save();
      
      await User.findByIdAndUpdate(req.user._id, { 
        $inc: { meetingsJoined: 1, totalMeetings: 1 } 
      });
    }
    
    if (meeting.status === 'scheduled') {
      meeting.status = 'ongoing';
      meeting.startedAt = new Date();
      await meeting.save();
    }
    
    res.json({ meeting });
  } catch (error) {
    console.error('Join meeting error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get meeting
exports.getMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    res.json({ meeting });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// End meeting
exports.endMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Only host can end meeting' });
    }
    
    meeting.status = 'completed';
    meeting.endedAt = new Date();
    if (meeting.startedAt) {
      meeting.duration = Math.floor((meeting.endedAt - meeting.startedAt) / 1000 / 60);
    }
    
    await meeting.save();
    
    res.json({ meeting });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Leave meeting
exports.leaveMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    meeting.participants = meeting.participants.filter(
      p => p.user?.toString() !== req.user._id.toString()
    );
    
    await meeting.save();
    
    res.json({ message: 'Left meeting successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get user meetings
exports.getUserMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [
        { host: req.user._id },
        { 'participants.user': req.user._id }
      ]
    }).sort({ createdAt: -1 }).limit(50);
    
    res.json({ meetings });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Send message
exports.sendMessage = async (req, res) => {
  try {
    const { message } = req.body;
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    const chatMessage = {
      user: req.user._id,
      userName: req.user.name,
      message,
      timestamp: new Date()
    };
    
    meeting.messages.push(chatMessage);
    await meeting.save();
    
    res.json({ message: chatMessage });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Add transcript
exports.addTranscript = async (req, res) => {
  try {
    const { text, speaker } = req.body;
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    meeting.transcript.push({
      speaker: speaker || req.user.name,
      text,
      timestamp: new Date()
    });
    await meeting.save();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get leaderboard
exports.getLeaderboard = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    const leaderboard = meeting.participants.map(p => ({
      userId: p.user,
      name: p.name,
      speakingTime: p.speakingTime || 0,
      chatCount: p.messagesCount || 0,
      reactionCount: p.reactions || 0,
      engagementScore: (p.speakingTime || 0) * 0.5 + (p.messagesCount || 0) * 0.3 + (p.reactions || 0) * 0.2
    })).sort((a, b) => b.engagementScore - a.engagementScore);
    
    res.json({ leaderboard });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Schedule meeting
exports.scheduleMeeting = async (req, res) => {
  try {
    const { title, scheduledTime, duration } = req.body;
    
    const meetingId = generateMeetingId();
    
    const meeting = await Meeting.create({
      meetingId,
      title: title || 'Scheduled Meeting',
      host: req.user._id,
      status: 'scheduled',
      scheduledAt: new Date(scheduledTime),
      duration: duration || 60,
      participants: []
    });
    
    res.status(201).json({ meeting });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get upcoming meetings
exports.getUpcomingMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      $or: [
        { host: req.user._id },
        { 'participants.user': req.user._id }
      ],
      status: 'scheduled',
      scheduledAt: { $gte: new Date() }
    }).sort({ scheduledAt: 1 }).limit(20);
    
    res.json({ meetings });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};
