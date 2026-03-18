const { GoogleGenerativeAI } = require('@google/generative-ai');
const AIUsageLog = require('../models/AIUsageLog');

class AISuggestionService {
  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    
    // Rate limits per feature (per hour)
    this.rateLimits = {
      meeting_title: 30,
      meeting_agenda: 20,
      silence_detection: 100,
      chat_reply: 100,
      meeting_summary: 10,
      action_items: 20,
      smart_notes: 30,
      participant_insights: 20
    };
  }

  // Check rate limit for user
  async checkRateLimit(userId, featureType) {
    const limit = this.rateLimits[featureType] || 50;
    return await AIUsageLog.checkRateLimit(userId, featureType, limit);
  }

  // Log AI usage
  async logUsage(data) {
    try {
      const log = new AIUsageLog(data);
      await log.save();
      return log;
    } catch (error) {
      console.error('Error logging AI usage:', error);
    }
  }

  // Generate meeting title suggestions
  async suggestMeetingTitle(userId, participants, context = {}) {
    const startTime = Date.now();
    const featureType = 'meeting_title';
    
    try {
      // Check rate limit
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return {
          success: false,
          error: 'Rate limit exceeded',
          resetAt: rateCheck.resetAt
        };
      }

      const participantNames = participants.map(p => p.name || p.email).join(', ');
      
      const prompt = `Generate 3 professional meeting title suggestions based on these participants: ${participantNames}.
      ${context.previousMeetings ? `Previous meeting topics: ${context.previousMeetings.join(', ')}` : ''}
      ${context.time ? `Meeting time: ${context.time}` : ''}
      
      Return as JSON array: ["title1", "title2", "title3"]
      Keep titles concise (3-6 words), professional, and relevant.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      // Parse JSON response
      let suggestions;
      try {
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        suggestions = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      } catch {
        suggestions = ['Team Sync Meeting', 'Project Discussion', 'Quick Catchup'];
      }

      // Log usage
      await this.logUsage({
        userId,
        featureType,
        prompt,
        response: JSON.stringify(suggestions),
        tokensUsed: response.length,
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return {
        success: true,
        suggestions,
        responseTimeMs: Date.now() - startTime
      };
    } catch (error) {
      await this.logUsage({
        userId,
        featureType,
        status: 'error',
        errorMessage: error.message,
        responseTimeMs: Date.now() - startTime
      });
      
      return {
        success: false,
        error: error.message,
        suggestions: ['Team Meeting', 'Project Sync', 'Quick Discussion']
      };
    }
  }

  // Generate meeting agenda suggestions
  async suggestMeetingAgenda(userId, meetingTitle, participants, duration = 30) {
    const startTime = Date.now();
    const featureType = 'meeting_agenda';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `Create a meeting agenda for: "${meetingTitle}"
      Participants: ${participants.map(p => p.name || p.email).join(', ')}
      Duration: ${duration} minutes
      
      Return as JSON:
      {
        "items": [
          { "title": "Item title", "duration": 5, "description": "Brief description" }
        ],
        "totalDuration": ${duration}
      }
      
      Keep items practical and time-boxed.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let agenda;
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        agenda = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
      } catch {
        agenda = {
          items: [
            { title: 'Opening & Introductions', duration: 5, description: 'Welcome and quick introductions' },
            { title: 'Main Discussion', duration: Math.floor(duration * 0.6), description: 'Core agenda items' },
            { title: 'Action Items & Next Steps', duration: 5, description: 'Assign tasks and timeline' },
            { title: 'Q&A and Wrap-up', duration: 5, description: 'Final questions and closing' }
          ],
          totalDuration: duration
        };
      }

      await this.logUsage({
        userId,
        featureType,
        prompt,
        response: JSON.stringify(agenda),
        tokensUsed: response.length,
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, agenda, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      await this.logUsage({
        userId,
        featureType,
        status: 'error',
        errorMessage: error.message,
        responseTimeMs: Date.now() - startTime
      });
      
      return { success: false, error: error.message };
    }
  }

  // Detect long silence and suggest action
  async detectSilenceAction(userId, meetingId, silenceDuration, meetingDuration, context = {}) {
    const startTime = Date.now();
    const featureType = 'silence_detection';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `A meeting has had ${silenceDuration} seconds of silence.
      Meeting duration so far: ${Math.floor(meetingDuration / 60)} minutes
      Participants: ${context.participantCount || 2}
      ${context.lastTopic ? `Last discussed topic: ${context.lastTopic}` : ''}
      
      Suggest a single helpful action. Return as JSON:
      {
        "suggestion": "The suggestion text",
        "type": "wrap_up" | "prompt_discussion" | "check_in" | "break_suggestion",
        "urgency": "low" | "medium" | "high"
      }`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let suggestion;
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        suggestion = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
      } catch {
        if (silenceDuration > 30) {
          suggestion = {
            suggestion: "It's been quiet for a while. Would you like to wrap up or move to the next topic?",
            type: 'wrap_up',
            urgency: 'medium'
          };
        } else {
          suggestion = {
            suggestion: "Would you like to continue discussing or move on?",
            type: 'prompt_discussion',
            urgency: 'low'
          };
        }
      }

      await this.logUsage({
        userId,
        featureType,
        meetingId,
        prompt,
        response: JSON.stringify(suggestion),
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, suggestion, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Generate smart chat reply suggestions
  async suggestChatReply(userId, meetingId, message, context = {}) {
    const startTime = Date.now();
    const featureType = 'chat_reply';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `Generate 3 professional quick reply suggestions for this meeting chat message:
      Message: "${message}"
      ${context.senderName ? `From: ${context.senderName}` : ''}
      ${context.meetingTopic ? `Meeting topic: ${context.meetingTopic}` : ''}
      
      Return as JSON array of short replies (max 50 chars each):
      ["reply1", "reply2", "reply3"]
      
      Keep replies professional, concise, and contextually appropriate.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let replies;
      try {
        const jsonMatch = response.match(/\[[\s\S]*\]/);
        replies = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
      } catch {
        replies = ['Got it, thanks!', 'Sounds good 👍', 'I agree'];
      }

      await this.logUsage({
        userId,
        featureType,
        meetingId,
        prompt,
        response: JSON.stringify(replies),
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, replies, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      return { 
        success: false, 
        error: error.message,
        replies: ['👍', 'Got it!', 'Thanks!']
      };
    }
  }

  // Generate post-meeting summary
  async generateMeetingSummary(userId, meetingId, transcript, metadata = {}) {
    const startTime = Date.now();
    const featureType = 'meeting_summary';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `Generate a comprehensive meeting summary from this transcript:
      
      Meeting Title: ${metadata.title || 'Team Meeting'}
      Duration: ${metadata.duration || 'N/A'}
      Participants: ${metadata.participants?.join(', ') || 'N/A'}
      
      Transcript:
      ${transcript.substring(0, 10000)}
      
      Return as JSON:
      {
        "summary": "2-3 paragraph executive summary",
        "keyPoints": ["point1", "point2", "point3"],
        "decisions": ["decision1", "decision2"],
        "actionItems": [
          { "task": "Task description", "assignee": "Person name", "deadline": "When" }
        ],
        "nextSteps": ["step1", "step2"],
        "sentiment": "positive" | "neutral" | "mixed" | "negative",
        "topics": ["topic1", "topic2"]
      }`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let summary;
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        summary = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
      } catch {
        summary = {
          summary: 'Meeting summary generation failed. Please review the transcript manually.',
          keyPoints: [],
          decisions: [],
          actionItems: [],
          nextSteps: [],
          sentiment: 'neutral',
          topics: []
        };
      }

      await this.logUsage({
        userId,
        featureType,
        meetingId,
        prompt: prompt.substring(0, 500),
        response: JSON.stringify(summary).substring(0, 2000),
        tokensUsed: response.length,
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, summary, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      await this.logUsage({
        userId,
        featureType,
        meetingId,
        status: 'error',
        errorMessage: error.message,
        responseTimeMs: Date.now() - startTime
      });
      
      return { success: false, error: error.message };
    }
  }

  // Generate action items from discussion
  async extractActionItems(userId, meetingId, transcript) {
    const startTime = Date.now();
    const featureType = 'action_items';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `Extract action items from this meeting transcript:
      
      ${transcript.substring(0, 8000)}
      
      Return as JSON:
      {
        "actionItems": [
          {
            "task": "Task description",
            "assignee": "Person name or 'Unassigned'",
            "priority": "high" | "medium" | "low",
            "deadline": "Mentioned deadline or 'TBD'",
            "context": "Brief context from discussion"
          }
        ],
        "followUps": ["followUp1", "followUp2"]
      }`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let items;
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        items = jsonMatch ? JSON.parse(jsonMatch[0]) : { actionItems: [], followUps: [] };
      } catch {
        items = { actionItems: [], followUps: [] };
      }

      await this.logUsage({
        userId,
        featureType,
        meetingId,
        response: JSON.stringify(items),
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, ...items, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Generate smart notes in real-time
  async generateSmartNotes(userId, meetingId, recentTranscript, existingNotes = []) {
    const startTime = Date.now();
    const featureType = 'smart_notes';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `Generate smart meeting notes from this recent discussion:
      
      ${recentTranscript}
      
      Existing notes: ${existingNotes.join('; ')}
      
      Return as JSON:
      {
        "notes": ["New note 1", "New note 2"],
        "highlight": "Most important point from this segment",
        "question": "Any question raised that needs follow-up"
      }
      
      Only include new, non-duplicate notes.`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let notes;
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        notes = jsonMatch ? JSON.parse(jsonMatch[0]) : { notes: [], highlight: null, question: null };
      } catch {
        notes = { notes: [], highlight: null, question: null };
      }

      await this.logUsage({
        userId,
        featureType,
        meetingId,
        response: JSON.stringify(notes),
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, ...notes, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Analyze participant engagement
  async analyzeParticipantInsights(userId, meetingId, participantData) {
    const startTime = Date.now();
    const featureType = 'participant_insights';
    
    try {
      const rateCheck = await this.checkRateLimit(userId, featureType);
      if (!rateCheck.allowed) {
        return { success: false, error: 'Rate limit exceeded' };
      }

      const prompt = `Analyze participant engagement from this meeting data:
      
      ${JSON.stringify(participantData)}
      
      Return as JSON:
      {
        "insights": [
          {
            "participant": "Name",
            "engagement": "high" | "medium" | "low",
            "contribution": "Brief observation",
            "suggestion": "How to better engage them"
          }
        ],
        "overallDynamics": "Brief team dynamics observation",
        "recommendations": ["recommendation1", "recommendation2"]
      }`;

      const result = await this.model.generateContent(prompt);
      const response = result.response.text();
      
      let insights;
      try {
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        insights = jsonMatch ? JSON.parse(jsonMatch[0]) : { insights: [], overallDynamics: '', recommendations: [] };
      } catch {
        insights = { insights: [], overallDynamics: '', recommendations: [] };
      }

      await this.logUsage({
        userId,
        featureType,
        meetingId,
        response: JSON.stringify(insights),
        responseTimeMs: Date.now() - startTime,
        status: 'success'
      });

      return { success: true, ...insights, responseTimeMs: Date.now() - startTime };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Get user's AI usage stats
  async getUserUsageStats(userId, days = 30) {
    return await AIUsageLog.getUsageStats(userId, days);
  }

  // Update suggestion acceptance
  async updateSuggestionAcceptance(logId, accepted) {
    try {
      await AIUsageLog.findByIdAndUpdate(logId, { accepted });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

module.exports = new AISuggestionService();
