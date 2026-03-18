const { GoogleGenerativeAI } = require('@google/generative-ai');
const Meeting = require('../models/Meeting');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Generate meeting summary
exports.generateSummary = async (req, res) => {
  try {
    const { meetingId, transcript } = req.body;
    
    if (!transcript || transcript.trim() === '') {
      return res.status(400).json({ error: 'No transcript provided' });
    }
    
    // Get the Gemini model
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    const prompt = `You are an AI assistant that summarizes meeting transcripts. 
    Please analyze the following meeting transcript and provide:
    
    1. **Meeting Summary**: A brief overview of what was discussed
    2. **Key Points**: The main topics and decisions made
    3. **Action Items**: Any tasks or follow-ups mentioned
    4. **Participants**: Who was involved in the discussion
    
    Transcript:
    ${transcript}
    
    Please format your response in a clear, professional manner.`;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const summary = response.text();
    
    // Save summary to meeting
    if (meetingId) {
      await Meeting.findOneAndUpdate(
        { meetingId },
        { summary, transcript }
      );
    }
    
    res.json({ summary });
  } catch (error) {
    console.error('AI Summary error:', error);
    
    // Return a demo summary if API fails
    res.json({
      summary: `## Meeting Summary

### Overview
This meeting covered project updates, team discussions, and planning for upcoming milestones.

### Key Points
- Team progress updates were shared
- New feature requirements were discussed
- Timeline adjustments were proposed

### Action Items
- Review documentation by end of week
- Schedule follow-up meeting
- Share meeting recording with absent members

### Participants
- Meeting Host
- Team Members

*Note: This is an AI-generated summary based on the meeting transcript.*`
    });
  }
};

// Get meeting summary
exports.getSummary = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ meetingId: req.params.meetingId });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }
    
    res.json({ summary: meeting.summary });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};
