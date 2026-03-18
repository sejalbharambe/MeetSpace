const AI_MeetingBrainService = require('../services/AI_MeetingBrainService');
const AI_MeetingInsights = require('../models/AI_MeetingInsights');
const Meeting = require('../models/Meeting');

// Generate insights for a meeting
exports.generateInsights = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { transcript, participants } = req.body;

    if (!transcript) {
      return res.status(400).json({ error: 'Transcript is required' });
    }

    const insights = await AI_MeetingBrainService.generateMeetingInsights(
      meetingId,
      transcript,
      participants || []
    );

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Generate insights error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get insights for a meeting
exports.getInsights = async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const insights = await AI_MeetingInsights.findOne({ meetingId });
    
    if (!insights) {
      return res.status(404).json({ error: 'No insights found for this meeting' });
    }

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Get insights error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Process real-time transcript chunk
exports.processTranscriptChunk = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { chunk, speaker } = req.body;

    if (!chunk) {
      return res.status(400).json({ error: 'Transcript chunk is required' });
    }

    const insights = await AI_MeetingBrainService.processTranscriptChunk(
      meetingId,
      chunk,
      speaker || 'Unknown'
    );

    res.json({
      success: true,
      data: { transcriptLength: insights.transcript.length }
    });
  } catch (error) {
    console.error('Process transcript chunk error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get summary only
exports.getSummary = async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const insights = await AI_MeetingInsights.findOne({ meetingId })
      .select('summary generatedAt');
    
    if (!insights) {
      return res.status(404).json({ error: 'No summary found' });
    }

    res.json({
      success: true,
      data: {
        summary: insights.summary,
        generatedAt: insights.generatedAt
      }
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get action points
exports.getActionPoints = async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const insights = await AI_MeetingInsights.findOne({ meetingId })
      .select('actionPoints');
    
    if (!insights) {
      return res.status(404).json({ error: 'No action points found' });
    }

    res.json({
      success: true,
      data: insights.actionPoints
    });
  } catch (error) {
    console.error('Get action points error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update action point status
exports.updateActionPoint = async (req, res) => {
  try {
    const { meetingId, actionId } = req.params;
    const { status, assignee } = req.body;

    const insights = await AI_MeetingInsights.findOne({ meetingId });
    
    if (!insights) {
      return res.status(404).json({ error: 'Insights not found' });
    }

    const actionPoint = insights.actionPoints.find(a => a.id === actionId);
    if (!actionPoint) {
      return res.status(404).json({ error: 'Action point not found' });
    }

    if (status) actionPoint.status = status;
    if (assignee) actionPoint.assignee = assignee;

    await insights.save();

    res.json({
      success: true,
      data: actionPoint
    });
  } catch (error) {
    console.error('Update action point error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get follow-up email
exports.getFollowUpEmail = async (req, res) => {
  try {
    const { meetingId } = req.params;
    
    const insights = await AI_MeetingInsights.findOne({ meetingId })
      .select('followUpEmail');
    
    if (!insights || !insights.followUpEmail) {
      return res.status(404).json({ error: 'No follow-up email found' });
    }

    res.json({
      success: true,
      data: insights.followUpEmail
    });
  } catch (error) {
    console.error('Get follow-up email error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get all insights for user's meetings
exports.getUserMeetingInsights = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user's meetings
    const meetings = await Meeting.find({ 
      $or: [{ host: userId }, { participants: userId }] 
    }).select('_id');

    const meetingIds = meetings.map(m => m._id);

    const insights = await AI_MeetingInsights.find({ 
      meetingId: { $in: meetingIds } 
    })
    .sort({ generatedAt: -1 })
    .limit(20);

    res.json({
      success: true,
      data: insights
    });
  } catch (error) {
    console.error('Get user meeting insights error:', error);
    res.status(500).json({ error: error.message });
  }
};
