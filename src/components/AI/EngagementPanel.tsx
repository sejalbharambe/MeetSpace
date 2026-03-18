import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trophy, Mic, MessageSquare, Heart,
  ChevronUp, ChevronDown, Award
} from 'lucide-react';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  engagementScore: number;
  percentile: number;
  badges: { type: string; name: string; icon: string }[];
  primaryBadge: string;
  speakingTime: number;
  chatCount: number;
  reactionCount: number;
}

interface Props {
  meetingId: string;
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
}

const BADGE_ICONS: Record<string, string> = {
  'most-active': '🏆',
  'top-speaker': '🎤',
  'chat-champion': '💬',
  'fast-responder': '⚡',
  'engagement-master': '🎯',
  'team-player': '🤝',
  'idea-generator': '💡',
  'problem-solver': '🔧'
};

export default function EngagementPanel({ meetingId, isOpen, onClose, currentUserId }: Props) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchLeaderboard();
      const interval = setInterval(fetchLeaderboard, 30000); // Refresh every 30 seconds
      return () => clearInterval(interval);
    }
  }, [isOpen, meetingId]);

  const fetchLeaderboard = async () => {
    try {
      const response = await fetch(`/api/ai-modules/engagement/${meetingId}/leaderboard`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setLeaderboard(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getRankStyle = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-yellow-100 border-yellow-400 text-yellow-700';
      case 2: return 'bg-gray-100 border-gray-400 text-gray-700';
      case 3: return 'bg-orange-100 border-orange-400 text-orange-700';
      default: return 'bg-white border-gray-200 text-gray-600';
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return rank.toString();
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed right-0 top-0 h-full w-80 bg-white shadow-xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-orange-500 to-red-500 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5" />
            <h2 className="font-semibold">Engagement Leaderboard</h2>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white">✕</button>
        </div>
        <p className="text-sm text-white/80 mt-1">Real-time participation tracking</p>
      </div>

      {/* Stats Overview */}
      <div className="p-4 bg-gray-50 border-b">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="flex items-center justify-center gap-1 text-gray-500">
              <Mic className="w-3 h-3" />
              <span className="text-xs">Speaking</span>
            </div>
            <p className="font-semibold text-sm">
              {formatTime(leaderboard.reduce((sum, l) => sum + l.speakingTime, 0))}
            </p>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-gray-500">
              <MessageSquare className="w-3 h-3" />
              <span className="text-xs">Messages</span>
            </div>
            <p className="font-semibold text-sm">
              {leaderboard.reduce((sum, l) => sum + l.chatCount, 0)}
            </p>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-gray-500">
              <Heart className="w-3 h-3" />
              <span className="text-xs">Reactions</span>
            </div>
            <p className="font-semibold text-sm">
              {leaderboard.reduce((sum, l) => sum + l.reactionCount, 0)}
            </p>
          </div>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-40">
            <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="text-center py-8">
            <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">No engagement data yet</p>
            <p className="text-gray-400 text-xs">Start participating to see scores</p>
          </div>
        ) : (
          <div className="space-y-2">
            {leaderboard.map(entry => (
              <motion.div
                key={entry.userId}
                layout
                className={`rounded-lg border p-3 cursor-pointer transition-all ${
                  entry.userId === currentUserId ? 'ring-2 ring-blue-400' : ''
                } ${getRankStyle(entry.rank)}`}
                onClick={() => setSelectedUser(
                  selectedUser === entry.userId ? null : entry.userId
                )}
              >
                <div className="flex items-center gap-3">
                  {/* Rank */}
                  <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center font-bold text-lg">
                    {getRankIcon(entry.rank)}
                  </div>

                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">
                        {entry.userName}
                        {entry.userId === currentUserId && (
                          <span className="text-xs text-blue-500 ml-1">(You)</span>
                        )}
                      </p>
                      {entry.primaryBadge && entry.primaryBadge !== 'none' && (
                        <span>{BADGE_ICONS[entry.primaryBadge] || '🏅'}</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      Score: {entry.engagementScore.toFixed(1)}
                    </p>
                  </div>

                  {/* Expand Icon */}
                  {selectedUser === entry.userId ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>

                {/* Expanded Details */}
                <AnimatePresence>
                  {selectedUser === entry.userId && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-3 pt-3 border-t overflow-hidden"
                    >
                      {/* Progress Bar */}
                      <div className="mb-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span>Engagement</span>
                          <span>{entry.percentile}%</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${entry.percentile}%` }}
                            className="h-full bg-gradient-to-r from-orange-500 to-red-500"
                          />
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-white/50 rounded p-2">
                          <Mic className="w-3 h-3 mx-auto text-gray-500" />
                          <p className="font-medium mt-1">{formatTime(entry.speakingTime)}</p>
                        </div>
                        <div className="bg-white/50 rounded p-2">
                          <MessageSquare className="w-3 h-3 mx-auto text-gray-500" />
                          <p className="font-medium mt-1">{entry.chatCount}</p>
                        </div>
                        <div className="bg-white/50 rounded p-2">
                          <Heart className="w-3 h-3 mx-auto text-gray-500" />
                          <p className="font-medium mt-1">{entry.reactionCount}</p>
                        </div>
                      </div>

                      {/* Badges */}
                      {entry.badges.length > 0 && (
                        <div className="mt-3">
                          <p className="text-xs text-gray-500 mb-1">Badges</p>
                          <div className="flex flex-wrap gap-1">
                            {entry.badges.map((badge, i) => (
                              <span
                                key={i}
                                className="text-xs px-2 py-0.5 bg-white rounded-full"
                                title={badge.name}
                              >
                                {BADGE_ICONS[badge.type] || '🏅'} {badge.name}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Badge Legend */}
      <div className="p-4 border-t bg-gray-50">
        <p className="text-xs text-gray-500 mb-2 flex items-center gap-1">
          <Award className="w-3 h-3" /> Available Badges
        </p>
        <div className="flex flex-wrap gap-1">
          {Object.entries(BADGE_ICONS).slice(0, 4).map(([type, icon]) => (
            <span key={type} className="text-xs bg-white px-2 py-0.5 rounded">
              {icon}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
