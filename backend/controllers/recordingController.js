const Recording = require('../models/Recording');
const Meeting = require('../models/Meeting');
const path = require('path');
const fs = require('fs');

// Upload recording
exports.uploadRecording = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const { meetingId, title, duration } = req.body;
    
    const recording = await Recording.create({
      meetingId,
      userId: req.user._id,
      userName: req.user.name,
      title: title || 'Meeting Recording',
      filename: req.file.filename,
      filepath: req.file.path,
      size: req.file.size,
      duration: parseInt(duration) || 0,
      format: path.extname(req.file.originalname).slice(1) || 'webm'
    });
    
    // Update meeting to indicate it has recording
    if (meetingId) {
      await Meeting.findOneAndUpdate(
        { meetingId },
        { hasRecording: true }
      );
    }
    
    res.status(201).json({ recording });
  } catch (error) {
    console.error('Upload recording error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get user recordings
exports.getUserRecordings = async (req, res) => {
  try {
    const recordings = await Recording.find({ userId: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json({ recordings });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get single recording
exports.getRecording = async (req, res) => {
  try {
    const recording = await Recording.findOne({
      _id: req.params.id,
      userId: req.user._id
    });
    
    if (!recording) {
      return res.status(404).json({ error: 'Recording not found' });
    }
    
    res.json({ recording });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete recording
exports.deleteRecording = async (req, res) => {
  try {
    const recording = await Recording.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });
    
    if (!recording) {
      return res.status(404).json({ error: 'Recording not found' });
    }
    
    // Delete file
    if (fs.existsSync(recording.filepath)) {
      fs.unlinkSync(recording.filepath);
    }
    
    res.json({ message: 'Recording deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Share recording
exports.shareRecording = async (req, res) => {
  try {
    const recording = await Recording.findOne({
      _id: req.params.id,
      userId: req.user._id
    });
    
    if (!recording) {
      return res.status(404).json({ error: 'Recording not found' });
    }
    
    // Generate share token
    const shareToken = require('crypto').randomBytes(32).toString('hex');
    recording.shareToken = shareToken;
    recording.isShared = true;
    await recording.save();
    
    res.json({ 
      shareUrl: `${process.env.FRONTEND_URL}/recordings/shared/${shareToken}`,
      shareToken
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get shared recording
exports.getSharedRecording = async (req, res) => {
  try {
    const recording = await Recording.findOne({
      shareToken: req.params.shareToken,
      isShared: true
    });
    
    if (!recording) {
      return res.status(404).json({ error: 'Recording not found' });
    }
    
    res.json({ recording });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Download recording
exports.downloadRecording = async (req, res) => {
  try {
    const recording = await Recording.findOne({
      _id: req.params.id,
      userId: req.user._id
    });
    
    if (!recording) {
      return res.status(404).json({ error: 'Recording not found' });
    }
    
    if (!fs.existsSync(recording.filepath)) {
      return res.status(404).json({ error: 'File not found' });
    }
    
    res.download(recording.filepath, recording.filename);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};
