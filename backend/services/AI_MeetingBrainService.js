const { GoogleGenerativeAI } = require('@google/generative-ai');
const AI_MeetingInsights = require('../models/AI_MeetingInsights');
const Meeting = require('../models/Meeting');

class AI_MeetingBrainService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  async generateMeetingInsights(meetingId, transcript, participants) {
    try {
      if (!transcript || transcript.trim().length < 50) {
        throw new Error('Transcript too short for analysis');
      }

      // Generate all insights in parallel
      const [summary, actionPoints, highlights, followUpEmail, sentiment, topics] = await Promise.all([
        this.generateSummary(transcript),
        this.extractActionPoints(transcript),
        this.extractHighlights(transcript),
        this.generateFollowUpEmail(transcript, participants),
        this.analyzeSentiment(transcript),
        this.extractTopics(transcript)
      ]);

      // Create or update insights document
      const insights = await AI_MeetingInsights.findOneAndUpdate(
        { meetingId },
        {
          meetingId,
          transcript,
          summary,
          actionPoints,
          highlights,
          followUpEmail,
          sentiment,
          topics,
          participants: participants.map(p => ({
            userId: p.userId,
            name: p.name,
            speakingTime: p.speakingTime || 0,
            contributionScore: p.contributionScore || 0
          })),
          generatedAt: new Date()
        },
        { upsert: true, new: true }
      );

      // Update meeting status
      await Meeting.findByIdAndUpdate(meetingId, {
        aiInsightsGenerated: true,
        aiInsightsId: insights._id
      });

      return insights;
    } catch (error) {
      console.error('AI Meeting Brain Error:', error);
      throw error;
    }
  }

  async generateSummary(transcript) {
    const prompt = `You are an expert meeting summarizer. Analyze the following meeting transcript and provide a comprehensive summary.

TRANSCRIPT:
${transcript}

Provide a clear, professional summary that:
1. Captures the main topics discussed
2. Highlights key decisions made
3. Notes any concerns raised
4. Summarizes the overall meeting outcome

Keep the summary concise but comprehensive (200-400 words).
Return only the summary text, no additional formatting.`;

    const result = await this.model.generateContent(prompt);
    return result.response.text();
  }

  async extractActionPoints(transcript) {
    const prompt = `Analyze this meeting transcript and extract all action items, tasks, and commitments made.

TRANSCRIPT:
${transcript}

For each action item, identify:
1. The specific task
2. Who is responsible (if mentioned)
3. Priority level (low/medium/high/urgent)
4. Due date (if mentioned)

Return as JSON array:
[
  {
    "id": "unique_id",
    "task": "description of task",
    "assignee": "person name or 'Unassigned'",
    "priority": "medium",
    "dueDate": "date or 'Not specified'",
    "status": "pending"
  }
]

Return ONLY valid JSON, no markdown or explanation.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(text);
    } catch {
      return [];
    }
  }

  async extractHighlights(transcript) {
    const prompt = `Identify the most important discussion points and highlights from this meeting transcript.

TRANSCRIPT:
${transcript}

Extract key highlights including:
1. Important decisions
2. Critical information shared
3. Key insights or ideas
4. Notable agreements or disagreements

Return as JSON array:
[
  {
    "id": "unique_id",
    "topic": "brief topic name",
    "description": "detailed description",
    "timestamp": "approximate time or 'N/A'",
    "importance": "high"
  }
]

Return ONLY valid JSON, no markdown or explanation.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(text);
    } catch {
      return [];
    }
  }

  async generateFollowUpEmail(transcript, participants) {
    const participantNames = participants.map(p => p.name).join(', ');
    
    const prompt = `Generate a professional follow-up email based on this meeting transcript.

TRANSCRIPT:
${transcript}

PARTICIPANTS: ${participantNames}

Create an email that:
1. Thanks participants for attending
2. Summarizes key discussion points
3. Lists action items with owners
4. Mentions next steps
5. Includes a professional closing

Return as JSON:
{
  "subject": "email subject line",
  "body": "full email body with proper formatting",
  "recipients": ["participant emails or names"]
}

Return ONLY valid JSON, no markdown or explanation.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(text);
    } catch {
      return {
        subject: 'Meeting Follow-up',
        body: 'Thank you for attending the meeting.',
        recipients: participants.map(p => p.name)
      };
    }
  }

  async analyzeSentiment(transcript) {
    const prompt = `Analyze the overall sentiment of this meeting transcript.

TRANSCRIPT:
${transcript}

Determine:
1. Overall sentiment (positive/neutral/negative)
2. Sentiment score (-1 to 1, where -1 is very negative, 0 is neutral, 1 is very positive)

Return as JSON:
{
  "overall": "positive",
  "score": 0.7
}

Return ONLY valid JSON.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(text);
    } catch {
      return { overall: 'neutral', score: 0 };
    }
  }

  async extractTopics(transcript) {
    const prompt = `Identify the main topics discussed in this meeting transcript and estimate the time/attention given to each.

TRANSCRIPT:
${transcript}

Return as JSON array:
[
  {
    "name": "topic name",
    "duration": estimated_minutes,
    "percentage": percentage_of_meeting
  }
]

Return ONLY valid JSON.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(text);
    } catch {
      return [];
    }
  }

  async getInsights(meetingId) {
    return AI_MeetingInsights.findOne({ meetingId }).populate('meetingId');
  }

  async processTranscriptChunk(meetingId, chunk, speaker) {
    // Real-time transcript processing
    const meeting = await Meeting.findById(meetingId);
    if (!meeting) throw new Error('Meeting not found');

    // Append to existing transcript or create new
    let insights = await AI_MeetingInsights.findOne({ meetingId });
    
    if (!insights) {
      insights = new AI_MeetingInsights({
        meetingId,
        transcript: '',
        summary: '',
        actionPoints: [],
        highlights: []
      });
    }

    // Add speaker label and timestamp
    const timestamp = new Date().toISOString();
    const formattedChunk = `[${timestamp}] ${speaker}: ${chunk}\n`;
    insights.transcript += formattedChunk;
    
    await insights.save();
    return insights;
  }
}

module.exports = new AI_MeetingBrainService();
