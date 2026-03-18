import { useState, useCallback, useRef, useEffect } from 'react';
import { api } from '../services/api';

// Use aiSuggestionsAPI for type reference
export type { };

interface Suggestion {
  id: string;
  type: string;
  content: string | string[];
  timestamp: Date;
  accepted?: boolean;
}

interface SilenceSuggestion {
  suggestion: string;
  type: 'wrap_up' | 'prompt_discussion' | 'check_in' | 'break_suggestion';
  urgency: 'low' | 'medium' | 'high';
}

interface AgendaItem {
  title: string;
  duration: number;
  description: string;
}

interface ActionItem {
  task: string;
  assignee: string;
  priority: 'high' | 'medium' | 'low';
  deadline: string;
  context?: string;
}

interface MeetingSummary {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
  nextSteps: string[];
  sentiment: 'positive' | 'neutral' | 'mixed' | 'negative';
  topics: string[];
}

export function useAISuggestions(meetingId?: string) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [silenceSuggestion, setSilenceSuggestion] = useState<SilenceSuggestion | null>(null);
  const [chatReplies, setChatReplies] = useState<string[]>([]);
  const [meetingSummary, setMeetingSummary] = useState<MeetingSummary | null>(null);
  const [agenda, setAgenda] = useState<{ items: AgendaItem[]; totalDuration: number } | null>(null);
  const [smartNotes, setSmartNotes] = useState<string[]>([]);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastSpeechTimeRef = useRef<number>(Date.now());
  const meetingStartTimeRef = useRef<number>(Date.now());

  // Suggest meeting title
  const suggestMeetingTitle = useCallback(async (
    participants: { name?: string; email: string }[],
    context?: { previousMeetings?: string[]; time?: string }
  ) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/ai-suggestions/suggest-title', {
        participants,
        context
      });
      
      if (response.data.success) {
        const newSuggestions = response.data.suggestions.map((s: string, i: number) => ({
          id: `title-${Date.now()}-${i}`,
          type: 'meeting_title',
          content: s,
          timestamp: new Date()
        }));
        
        setSuggestions(prev => [...newSuggestions, ...prev]);
        return response.data.suggestions;
      } else {
        throw new Error(response.data.error);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get suggestions';
      setError(errorMessage);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Suggest meeting agenda
  const suggestMeetingAgenda = useCallback(async (
    meetingTitle: string,
    participants: { name?: string; email: string }[],
    duration: number = 30
  ) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/ai-suggestions/suggest-agenda', {
        meetingTitle,
        participants,
        duration
      });
      
      if (response.data.success) {
        setAgenda(response.data.agenda);
        return response.data.agenda;
      } else {
        throw new Error(response.data.error);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate agenda';
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Start silence detection
  const startSilenceDetection = useCallback((
    context: { participantCount?: number; lastTopic?: string } = {}
  ) => {
    meetingStartTimeRef.current = Date.now();
    lastSpeechTimeRef.current = Date.now();
    
    const checkSilence = async () => {
      const silenceDuration = (Date.now() - lastSpeechTimeRef.current) / 1000;
      const meetingDuration = (Date.now() - meetingStartTimeRef.current) / 1000;
      
      // Only check if silence is more than 30 seconds
      if (silenceDuration > 30) {
        try {
          const response = await api.post('/ai-suggestions/detect-silence', {
            meetingId,
            silenceDuration,
            meetingDuration,
            context
          });
          
          if (response.data.success) {
            setSilenceSuggestion(response.data.suggestion);
          }
        } catch (err) {
          console.error('Silence detection error:', err);
        }
      }
    };
    
    // Check every 10 seconds
    silenceTimerRef.current = setInterval(checkSilence, 10000);
    
    return () => {
      if (silenceTimerRef.current) {
        clearInterval(silenceTimerRef.current);
      }
    };
  }, [meetingId]);

  // Report speech activity (to reset silence timer)
  const reportSpeechActivity = useCallback(() => {
    lastSpeechTimeRef.current = Date.now();
    setSilenceSuggestion(null);
  }, []);

  // Stop silence detection
  const stopSilenceDetection = useCallback(() => {
    if (silenceTimerRef.current) {
      clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setSilenceSuggestion(null);
  }, []);

  // Suggest chat replies
  const suggestChatReply = useCallback(async (
    message: string,
    context?: { senderName?: string; meetingTopic?: string }
  ) => {
    setIsLoading(true);
    
    try {
      const response = await api.post('/ai-suggestions/suggest-reply', {
        meetingId,
        message,
        context
      });
      
      if (response.data.success) {
        setChatReplies(response.data.replies);
        return response.data.replies;
      } else {
        return ['👍', 'Got it!', 'Thanks!'];
      }
    } catch {
      return ['👍', 'Got it!', 'Thanks!'];
    } finally {
      setIsLoading(false);
    }
  }, [meetingId]);

  // Clear chat replies
  const clearChatReplies = useCallback(() => {
    setChatReplies([]);
  }, []);

  // Generate meeting summary
  const generateMeetingSummary = useCallback(async (
    transcript: string,
    metadata?: { title?: string; duration?: string; participants?: string[] }
  ) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await api.post('/ai-suggestions/generate-summary', {
        meetingId,
        transcript,
        metadata
      });
      
      if (response.data.success) {
        setMeetingSummary(response.data.summary);
        return response.data.summary;
      } else {
        throw new Error(response.data.error);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate summary';
      setError(errorMessage);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [meetingId]);

  // Extract action items
  const extractActionItems = useCallback(async (transcript: string) => {
    setIsLoading(true);
    
    try {
      const response = await api.post('/ai-suggestions/extract-actions', {
        meetingId,
        transcript
      });
      
      if (response.data.success) {
        setActionItems(response.data.actionItems || []);
        return response.data;
      }
      return { actionItems: [], followUps: [] };
    } catch {
      return { actionItems: [], followUps: [] };
    } finally {
      setIsLoading(false);
    }
  }, [meetingId]);

  // Generate smart notes
  const generateSmartNotes = useCallback(async (
    recentTranscript: string,
    existingNotes: string[] = []
  ) => {
    try {
      const response = await api.post('/ai-suggestions/smart-notes', {
        meetingId,
        recentTranscript,
        existingNotes
      });
      
      if (response.data.success && response.data.notes) {
        setSmartNotes(prev => [...prev, ...response.data.notes]);
        return response.data;
      }
      return { notes: [], highlight: null, question: null };
    } catch {
      return { notes: [], highlight: null, question: null };
    }
  }, [meetingId]);

  // Accept or reject suggestion
  const respondToSuggestion = useCallback(async (
    suggestionId: string,
    accepted: boolean
  ) => {
    setSuggestions(prev => 
      prev.map(s => s.id === suggestionId ? { ...s, accepted } : s)
    );
    
    try {
      await api.patch(`/ai-suggestions/acceptance/${suggestionId}`, { accepted });
    } catch (err) {
      console.error('Failed to update suggestion acceptance:', err);
    }
  }, []);

  // Dismiss silence suggestion
  const dismissSilenceSuggestion = useCallback(() => {
    setSilenceSuggestion(null);
    lastSpeechTimeRef.current = Date.now();
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) {
        clearInterval(silenceTimerRef.current);
      }
    };
  }, []);

  return {
    // State
    isLoading,
    error,
    suggestions,
    silenceSuggestion,
    chatReplies,
    meetingSummary,
    agenda,
    smartNotes,
    actionItems,
    
    // Actions
    suggestMeetingTitle,
    suggestMeetingAgenda,
    startSilenceDetection,
    stopSilenceDetection,
    reportSpeechActivity,
    suggestChatReply,
    clearChatReplies,
    generateMeetingSummary,
    extractActionItems,
    generateSmartNotes,
    respondToSuggestion,
    dismissSilenceSuggestion
  };
}
