import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Brain, FileText, CheckSquare, Sparkles, Mail, 
  Loader2, ChevronDown, ChevronUp, Copy, Check,
  AlertCircle
} from 'lucide-react';

interface ActionPoint {
  id: string;
  task: string;
  assignee: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate: string;
  status: 'pending' | 'in-progress' | 'completed';
}

interface Highlight {
  id: string;
  topic: string;
  description: string;
  importance: 'low' | 'medium' | 'high';
}

interface MeetingInsights {
  summary: string;
  actionPoints: ActionPoint[];
  highlights: Highlight[];
  followUpEmail: {
    subject: string;
    body: string;
  };
  sentiment: {
    overall: 'positive' | 'neutral' | 'negative';
    score: number;
  };
}

interface Props {
  meetingId: string;
  isOpen: boolean;
  onClose: () => void;
  transcript: string;
}

export default function MeetingBrainPanel({ meetingId, isOpen, onClose, transcript }: Props) {
  const [insights, setInsights] = useState<MeetingInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'actions' | 'highlights' | 'email'>('summary');
  const [copied, setCopied] = useState(false);
  const [expandedAction, setExpandedAction] = useState<string | null>(null);

  const generateInsights = async () => {
    if (!transcript || transcript.length < 50) {
      setError('Not enough transcript data to generate insights');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/ai-modules/meeting-brain/${meetingId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ transcript, participants: [] })
      });

      if (!response.ok) throw new Error('Failed to generate insights');

      const data = await response.json();
      setInsights(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate insights');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-700';
      case 'high': return 'bg-orange-100 text-orange-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      default: return 'bg-green-100 text-green-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in-progress': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed right-0 top-0 h-full w-96 bg-white shadow-xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-purple-600 to-indigo-600 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            <h2 className="font-semibold">AI Meeting Brain</h2>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">✕</button>
        </div>
        <p className="text-sm text-white/80 mt-1">Intelligent meeting analysis</p>
      </div>

      {/* Generate Button */}
      {!insights && !loading && (
        <div className="p-6 flex flex-col items-center justify-center flex-1">
          <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center mb-4">
            <Brain className="w-10 h-10 text-purple-600" />
          </div>
          <h3 className="font-semibold text-gray-800 mb-2">Generate AI Insights</h3>
          <p className="text-sm text-gray-500 text-center mb-4">
            Analyze your meeting transcript to get summary, action points, and more.
          </p>
          <button
            onClick={generateInsights}
            disabled={transcript.length < 50}
            className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Generate Insights
          </button>
          {transcript.length < 50 && (
            <p className="text-xs text-gray-400 mt-2">Need more transcript data</p>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <Loader2 className="w-10 h-10 text-purple-600 animate-spin mb-4" />
          <p className="text-gray-600">Analyzing meeting...</p>
          <p className="text-sm text-gray-400">This may take a moment</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-4 m-4 bg-red-50 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
          <div>
            <p className="text-sm text-red-700">{error}</p>
            <button
              onClick={generateInsights}
              className="text-sm text-red-600 underline mt-1"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Insights */}
      {insights && (
        <>
          {/* Tabs */}
          <div className="flex border-b">
            {[
              { id: 'summary', icon: FileText, label: 'Summary' },
              { id: 'actions', icon: CheckSquare, label: 'Actions' },
              { id: 'highlights', icon: Sparkles, label: 'Highlights' },
              { id: 'email', icon: Mail, label: 'Email' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex-1 py-3 text-xs font-medium flex flex-col items-center gap-1 transition-colors ${
                  activeTab === tab.id
                    ? 'text-purple-600 border-b-2 border-purple-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto p-4">
            <AnimatePresence mode="wait">
              {/* Summary Tab */}
              {activeTab === 'summary' && (
                <motion.div
                  key="summary"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  {/* Sentiment */}
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Meeting Sentiment</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg ${
                        insights.sentiment.overall === 'positive' ? '😊' :
                        insights.sentiment.overall === 'negative' ? '😟' : '😐'
                      }`}>
                        {insights.sentiment.overall === 'positive' ? '😊' :
                         insights.sentiment.overall === 'negative' ? '😟' : '😐'}
                      </span>
                      <span className="capitalize text-sm font-medium">
                        {insights.sentiment.overall}
                      </span>
                      <span className="text-xs text-gray-400">
                        ({(insights.sentiment.score * 100).toFixed(0)}%)
                      </span>
                    </div>
                  </div>

                  {/* Summary */}
                  <div className="relative">
                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                      {insights.summary}
                    </p>
                    <button
                      onClick={() => copyToClipboard(insights.summary)}
                      className="absolute top-0 right-0 p-1 text-gray-400 hover:text-gray-600"
                    >
                      {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Actions Tab */}
              {activeTab === 'actions' && (
                <motion.div
                  key="actions"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-3"
                >
                  {insights.actionPoints.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-8">
                      No action points detected
                    </p>
                  ) : (
                    insights.actionPoints.map(action => (
                      <div
                        key={action.id}
                        className="border rounded-lg overflow-hidden"
                      >
                        <button
                          onClick={() => setExpandedAction(
                            expandedAction === action.id ? null : action.id
                          )}
                          className="w-full p-3 flex items-start gap-3 hover:bg-gray-50"
                        >
                          <div className={`w-2 h-2 rounded-full mt-1.5 ${getStatusColor(action.status)}`} />
                          <div className="flex-1 text-left">
                            <p className="text-sm text-gray-800">{action.task}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`text-xs px-2 py-0.5 rounded ${getPriorityColor(action.priority)}`}>
                                {action.priority}
                              </span>
                              {action.assignee && (
                                <span className="text-xs text-gray-500">
                                  @{action.assignee}
                                </span>
                              )}
                            </div>
                          </div>
                          {expandedAction === action.id ? (
                            <ChevronUp className="w-4 h-4 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-gray-400" />
                          )}
                        </button>
                        {expandedAction === action.id && (
                          <div className="px-3 pb-3 border-t bg-gray-50">
                            <div className="pt-2 space-y-2 text-xs">
                              <div className="flex justify-between">
                                <span className="text-gray-500">Due Date:</span>
                                <span>{action.dueDate || 'Not set'}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-500">Status:</span>
                                <span className="capitalize">{action.status}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </motion.div>
              )}

              {/* Highlights Tab */}
              {activeTab === 'highlights' && (
                <motion.div
                  key="highlights"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-3"
                >
                  {insights.highlights.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-8">
                      No highlights detected
                    </p>
                  ) : (
                    insights.highlights.map(highlight => (
                      <div
                        key={highlight.id}
                        className={`p-3 rounded-lg border-l-4 ${
                          highlight.importance === 'high' 
                            ? 'border-red-500 bg-red-50' 
                            : highlight.importance === 'medium'
                            ? 'border-yellow-500 bg-yellow-50'
                            : 'border-gray-300 bg-gray-50'
                        }`}
                      >
                        <h4 className="font-medium text-sm text-gray-800">
                          {highlight.topic}
                        </h4>
                        <p className="text-xs text-gray-600 mt-1">
                          {highlight.description}
                        </p>
                      </div>
                    ))
                  )}
                </motion.div>
              )}

              {/* Email Tab */}
              {activeTab === 'email' && (
                <motion.div
                  key="email"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="border rounded-lg overflow-hidden">
                    <div className="p-3 bg-gray-50 border-b">
                      <p className="text-xs text-gray-500">Subject</p>
                      <p className="text-sm font-medium">{insights.followUpEmail.subject}</p>
                    </div>
                    <div className="p-3">
                      <p className="text-xs text-gray-500 mb-2">Body</p>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">
                        {insights.followUpEmail.body}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(
                      `Subject: ${insights.followUpEmail.subject}\n\n${insights.followUpEmail.body}`
                    )}
                    className="mt-3 w-full py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 flex items-center justify-center gap-2"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    Copy Email
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Regenerate Button */}
          <div className="p-4 border-t">
            <button
              onClick={generateInsights}
              disabled={loading}
              className="w-full py-2 border border-purple-600 text-purple-600 rounded-lg text-sm hover:bg-purple-50 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              Regenerate Insights
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}
