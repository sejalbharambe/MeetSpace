const express = require('express');
const router = express.Router();
const Recording = require('../models/Recording');
const { auth } = require('../middleware/auth');

// Get user's recordings
router.get('/', auth, async (req, res) => {
  try {
    const recordings = await Recording.find({ userId: req.user.userId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      recordings: recordings.map(r => ({
        id: r._id,
        meetingId: r.meetingId,
        title: r.title,
        duration: r.duration,
        size: r.size,
        url: r.url,
        createdAt: r.createdAt
      }))
    });
  } catch (error) {
    console.error('Get recordings error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get recordings' 
    });
  }
});

// Save recording
router.post('/', auth, async (req, res) => {
  try {
    const { meetingId, title, duration, size, url, blob } = req.body;

    const recording = new Recording({
      userId: req.user.userId,
      meetingId,
      title: title || `Recording ${new Date().toLocaleDateString()}`,
      duration: duration || 0,
      size: size || 0,
      url: url || null,
      blob: blob || null,
      createdAt: new Date()
    });

    await recording.save();

    res.status(201).json({
      success: true,
      message: 'Recording saved successfully',
      recording: {
        id: recording._id,
        meetingId: recording.meetingId,
        title: recording.title,
        duration: recording.duration,
        createdAt: recording.createdAt
      }
    });
  } catch (error) {
    console.error('Save recording error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to save recording' 
    });
  }
});

// Get single recording
router.get('/:recordingId', auth, async (req, res) => {
  try {
    const { recordingId } = req.params;
    
    const recording = await Recording.findById(recordingId);
    
    if (!recording) {
      return res.status(404).json({ 
        success: false, 
        message: 'Recording not found' 
      });
    }

    // Check ownership
    if (recording.userId.toString() !== req.user.userId && req.user.role !== 'admin' && req.user.role !== 'super-admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    res.json({
      success: true,
      recording: {
        id: recording._id,
        meetingId: recording.meetingId,
        title: recording.title,
        duration: recording.duration,
        size: recording.size,
        url: recording.url,
        createdAt: recording.createdAt
      }
    });
  } catch (error) {
    console.error('Get recording error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get recording' 
    });
  }
});

// Delete recording
router.delete('/:recordingId', auth, async (req, res) => {
  try {
    const { recordingId } = req.params;
    
    const recording = await Recording.findById(recordingId);
    
    if (!recording) {
      return res.status(404).json({ 
        success: false, 
        message: 'Recording not found' 
      });
    }

    // Check ownership
    if (recording.userId.toString() !== req.user.userId && req.user.role !== 'admin' && req.user.role !== 'super-admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied' 
      });
    }

    await Recording.findByIdAndDelete(recordingId);

    res.json({
      success: true,
      message: 'Recording deleted successfully'
    });
  } catch (error) {
    console.error('Delete recording error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to delete recording' 
    });
  }
});

module.exports = router;
