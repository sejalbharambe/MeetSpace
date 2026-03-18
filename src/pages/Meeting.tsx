import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Video, VideoOff, Monitor, PhoneOff,
  MessageSquare, Users, Settings, Smile, Circle,
  Send, X, MonitorUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Toast, { ToastData } from '../components/Toast';
import SettingsPanel from '../components/SettingsPanel';
import ParticipantPanel from '../components/ParticipantPanel';
import LoadingScreen from '../components/LoadingScreen';
import { socketService } from '../services/socket';
import { useMediaDevices } from '../hooks/useMediaDevices';

interface Message {
  id: string;
  odUserId?: string;
  user: string;
  text: string;
  timestamp: Date;
}

interface Reaction {
  id: string;
  emoji: string;
  x: number;
}

interface Participant {
  id: string;
  name: string;
  odSocketId?: string;
  avatar: string;
  isMuted: boolean;
  isVideoOff: boolean;
  isHost: boolean;
  isSpeaking: boolean;
  stream?: MediaStream;
}

interface CursorPosition {
  odUserId: string;
  name: string;
  x: number;
  y: number;
  color: string;
}

const REACTIONS = ['👍', '👏', '❤️', '🎉', '😂', '🔥'];
const CURSOR_COLORS = ['#3B82F6', '#8B5CF6', '#EC4899', '#10B981', '#F59E0B', '#EF4444'];

export default function Meeting() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Media devices hook
  const {
    stream,
    videoEnabled,
    audioEnabled,
    isLoading: mediaLoading,
    error: mediaError,
    startMedia,
    stopMedia,
    toggleVideo,
    toggleAudio,
    getScreenShare,
    stopScreenShare,
  } = useMediaDevices();

  // States
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [cursors, setCursors] = useState<CursorPosition[]>([]);
  const [displayName, setDisplayName] = useState(user?.name || 'You');

  const meetingId = id || 'MS-0000-0000';

  // Toast notification helper
  const addToast = useCallback((type: ToastData['type'], message: string) => {
    const newToast: ToastData = {
      id: Date.now().toString(),
      type,
      message,
    };
    setToasts((prev) => [...prev, newToast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
    }, 4000);
  }, []);

  // Initialize media and socket
  useEffect(() => {
    const initMeeting = async () => {
      try {
        // Start camera/microphone
        const success = await startMedia();
        if (!success && mediaError) {
          setConnectionError(mediaError);
        }

        // Connect to socket
        const socket = socketService.connect();
        
        // Wait for socket connection
        socket.on('connect', () => {
          // Join meeting room
          socketService.joinMeeting({
            meetingId,
            userName: user?.name || 'Guest',
            userId: user?.id || socket.id || 'guest',
          });
        });

        // Handle socket errors
        socket.on('connect_error', () => {
          setConnectionError('Failed to connect to meeting server. Please try again.');
        });

        setIsLoading(false);
        addToast('success', 'Connected to meeting');

      } catch (error) {
        setConnectionError('Failed to initialize meeting');
        setIsLoading(false);
      }
    };

    initMeeting();

    return () => {
      stopMedia();
      socketService.leaveMeeting();
      socketService.disconnect();
    };
  }, [meetingId, user, startMedia, stopMedia, addToast, mediaError]);

  // Update video element when stream changes
  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  // Socket event listeners
  useEffect(() => {
    // Participants
    socketService.onMeetingParticipants((participants) => {
      setParticipants(participants.map((p, i) => ({
        id: p.odUserId,
        name: p.odName,
        odSocketId: p.odSocketId,
        avatar: CURSOR_COLORS[i % CURSOR_COLORS.length],
        isMuted: false,
        isVideoOff: false,
        isHost: false,
        isSpeaking: false,
      })));
    });

    socketService.onUserJoined((data) => {
      addToast('join', `${data.odName} joined the meeting`);
      setParticipants((prev) => {
        if (prev.find(p => p.id === data.odUserId)) return prev;
        return [...prev, {
          id: data.odUserId,
          name: data.odName,
          odSocketId: data.odSocketId,
          avatar: CURSOR_COLORS[prev.length % CURSOR_COLORS.length],
          isMuted: false,
          isVideoOff: false,
          isHost: false,
          isSpeaking: false,
        }];
      });
    });

    socketService.onUserLeft((data) => {
      addToast('leave', `${data.odName} left the meeting`);
      setParticipants((prev) => prev.filter(p => p.id !== data.odUserId));
      setCursors((prev) => prev.filter(c => c.odUserId !== data.odUserId));
    });

    // Messages
    socketService.onNewMessage((message) => {
      setMessages((prev) => [...prev, {
        id: message.id,
        odUserId: message.odUserId,
        user: message.odUserName,
        text: message.message,
        timestamp: new Date(message.timestamp),
      }]);
    });

    // Reactions
    socketService.onNewReaction((data) => {
      const newReaction: Reaction = {
        id: Date.now().toString(),
        emoji: data.emoji,
        x: Math.random() * 60 + 20,
      };
      setReactions((prev) => [...prev, newReaction]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== newReaction.id));
      }, 3000);
    });

    // Cursors
    socketService.onCursorUpdate((data) => {
      setCursors((prev) => {
        const existing = prev.find(c => c.odUserId === data.odUserId);
        if (existing) {
          return prev.map(c => c.odUserId === data.odUserId 
            ? { ...c, x: data.x, y: data.y }
            : c
          );
        }
        return [...prev, {
          odUserId: data.odUserId,
          name: data.odName,
          x: data.x,
          y: data.y,
          color: CURSOR_COLORS[prev.length % CURSOR_COLORS.length],
        }];
      });
    });

    // Mute/Video status
    socketService.onUserMuteChanged((data) => {
      setParticipants((prev) => prev.map(p => 
        p.id === data.odUserId ? { ...p, isMuted: data.isMuted } : p
      ));
    });

    socketService.onUserVideoChanged((data) => {
      setParticipants((prev) => prev.map(p => 
        p.id === data.odUserId ? { ...p, isVideoOff: data.isVideoOff } : p
      ));
    });

    // Recording notifications
    socketService.onRecordingStarted((data) => {
      addToast('recording', `${data.startedBy} started recording`);
    });

    socketService.onRecordingStopped(() => {
      addToast('info', 'Recording stopped');
    });

    // Screen share
    socketService.onUserScreenSharing((data) => {
      addToast('info', `${data.odUserName} is sharing their screen`);
    });

    socketService.onUserStoppedSharing(() => {
      addToast('info', 'Screen sharing stopped');
    });
  }, [addToast]);

  // Track cursor position and send to others
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const x = (e.clientX / window.innerWidth) * 100;
      const y = (e.clientY / window.innerHeight) * 100;
      socketService.sendCursorMove(x, y);
    };

    const throttledMouseMove = throttle(handleMouseMove, 50);
    window.addEventListener('mousemove', throttledMouseMove);

    return () => {
      window.removeEventListener('mousemove', throttledMouseMove);
    };
  }, []);

  // Recording timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      switch (e.key.toLowerCase()) {
        case 'm':
          handleToggleMute();
          break;
        case 'v':
          handleToggleVideo();
          break;
        case 'r':
          setShowReactions((prev) => !prev);
          break;
        case 'c':
          setShowChat((prev) => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handlers
  const handleToggleMute = () => {
    toggleAudio();
    socketService.notifyMuteChanged(!audioEnabled);
  };

  const handleToggleVideo = () => {
    toggleVideo();
    socketService.notifyVideoChanged(!videoEnabled);
  };

  const handleScreenShare = async () => {
    if (isScreenSharing) {
      if (screenStream) {
        stopScreenShare(screenStream);
        setScreenStream(null);
      }
      setIsScreenSharing(false);
      socketService.notifyScreenShareStopped();
      addToast('info', 'Screen sharing stopped');
    } else {
      const shareStream = await getScreenShare();
      if (shareStream) {
        setScreenStream(shareStream);
        setIsScreenSharing(true);
        socketService.notifyScreenShareStarted();
        addToast('info', 'You are now sharing your screen');
        
        // Handle stream ended
        shareStream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          setScreenStream(null);
          socketService.notifyScreenShareStopped();
        };
      }
    }
  };

  const handleRecording = async () => {
    if (isRecording) {
      // Stop recording
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      socketService.notifyRecordingStopped();
      addToast('recording', 'Recording saved');
    } else {
      // Start recording
      if (!stream) {
        addToast('error', 'No media stream available');
        return;
      }

      try {
        const combinedStream = new MediaStream([
          ...stream.getTracks(),
          ...(screenStream?.getTracks() || []),
        ]);

        const mediaRecorder = new MediaRecorder(combinedStream, {
          mimeType: 'video/webm;codecs=vp9,opus',
        });

        recordedChunksRef.current = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            recordedChunksRef.current.push(e.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          
          // Download the recording
          const a = document.createElement('a');
          a.href = url;
          a.download = `MeetSpace-${meetingId}-${Date.now()}.webm`;
          a.click();
          
          // Save to session storage for recordings page
          const recordings = JSON.parse(sessionStorage.getItem('meetspace-recordings') || '[]');
          recordings.push({
            id: Date.now().toString(),
            meetingId,
            meetingName: `Meeting ${meetingId}`,
            date: new Date().toISOString(),
            duration: recordingTime,
          });
          sessionStorage.setItem('meetspace-recordings', JSON.stringify(recordings));
          
          setRecordingTime(0);
        };

        mediaRecorder.start(1000);
        mediaRecorderRef.current = mediaRecorder;
        setIsRecording(true);
        socketService.notifyRecordingStarted();
        addToast('recording', 'Recording started');
      } catch (error) {
        addToast('error', 'Failed to start recording');
      }
    }
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    socketService.sendMessage(newMessage);
    
    // Add message locally
    setMessages((prev) => [...prev, {
      id: Date.now().toString(),
      user: displayName,
      text: newMessage,
      timestamp: new Date(),
    }]);
    
    setNewMessage('');
  };

  const sendReaction = (emoji: string) => {
    socketService.sendReaction(emoji);
    
    // Show locally too
    const newReaction: Reaction = {
      id: Date.now().toString(),
      emoji,
      x: Math.random() * 60 + 20,
    };
    setReactions((prev) => [...prev, newReaction]);
    setShowReactions(false);

    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== newReaction.id));
    }, 3000);
  };

  const leaveMeeting = () => {
    stopMedia();
    if (screenStream) {
      stopScreenShare(screenStream);
    }
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    socketService.leaveMeeting();
    navigate('/dashboard');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Loading state
  if (isLoading || mediaLoading) {
    return <LoadingScreen message="Joining meeting..." />;
  }

  // Error state
  if (connectionError) {
    return (
      <div className="h-screen bg-[#1a1a1a] flex items-center justify-center">
        <div className="bg-[#242424] p-8 rounded-2xl max-w-md text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <X className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Connection Error</h2>
          <p className="text-gray-400 mb-6">{connectionError}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#1a1a1a] flex flex-col overflow-hidden">
      {/* Toast Notifications */}
      <Toast toasts={toasts} removeToast={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <SettingsPanel
            isOpen={showSettings}
            onClose={() => setShowSettings(false)}
            userName={displayName}
            onNameChange={setDisplayName}
          />
        )}
      </AnimatePresence>

      {/* Top Bar */}
      <div className="h-14 bg-[#242424] flex items-center justify-between px-4 border-b border-gray-800">
        <div className="flex items-center gap-4">
          <span className="text-white font-medium">{meetingId}</span>
          <span className="text-gray-400 text-sm">|</span>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-green-400 text-sm">Connected</span>
          </div>
          <span className="text-gray-400 text-sm">|</span>
          <span className="text-gray-400 text-sm">{participants.length + 1} participants</span>
        </div>

        <div className="flex items-center gap-4">
          {isRecording && (
            <div className="flex items-center gap-2 bg-red-500/20 px-3 py-1.5 rounded-full">
              <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-400 text-sm font-medium">REC {formatTime(recordingTime)}</span>
            </div>
          )}
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 hover:bg-gray-700 rounded-full transition-colors"
          >
            <Settings className="w-5 h-5 text-gray-400" />
          </button>
          <button
            onClick={leaveMeeting}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
          >
            Leave
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Video Grid */}
        <div className={`flex-1 p-4 transition-all duration-300 ${showChat || showParticipants ? 'mr-80' : ''}`}>
          {/* Screen Share Banner */}
          {isScreenSharing && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 bg-blue-600 text-white px-4 py-3 rounded-lg flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <MonitorUp className="w-5 h-5" />
                <span>You are sharing your screen</span>
              </div>
              <button
                onClick={handleScreenShare}
                className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-md text-sm transition-colors"
              >
                Stop Sharing
              </button>
            </motion.div>
          )}

          <div className={`grid gap-4 h-full ${
            participants.length === 0 ? 'grid-cols-1' :
            participants.length === 1 ? 'grid-cols-2' :
            participants.length <= 3 ? 'grid-cols-2' :
            'grid-cols-2 lg:grid-cols-3'
          }`}>
            {/* Your Video */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className={`relative bg-[#2d2d2d] rounded-xl overflow-hidden ${
                isScreenSharing ? 'ring-4 ring-blue-500' : ''
              }`}
            >
              {!videoEnabled ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center text-white text-3xl font-semibold">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
              )}
              <div className="absolute bottom-3 left-3 flex items-center gap-2">
                <span className="bg-black/60 backdrop-blur-sm text-white px-3 py-1 rounded-md text-sm">
                  {displayName} (You)
                </span>
              </div>
              <div className="absolute bottom-3 right-3 flex gap-2">
                {!audioEnabled && (
                  <div className="bg-red-500 p-1.5 rounded-full">
                    <MicOff className="w-4 h-4 text-white" />
                  </div>
                )}
                {!videoEnabled && (
                  <div className="bg-red-500 p-1.5 rounded-full">
                    <VideoOff className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
            </motion.div>

            {/* Participant Videos */}
            {participants.map((participant, index) => (
              <motion.div
                key={participant.id}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: index * 0.1 }}
                className={`relative bg-[#2d2d2d] rounded-xl overflow-hidden ${
                  participant.isSpeaking ? 'ring-4 ring-green-500' : ''
                }`}
              >
                {participant.isVideoOff ? (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-semibold"
                      style={{ backgroundColor: participant.avatar }}
                    >
                      {participant.name.charAt(0)}
                    </div>
                  </div>
                ) : participant.stream ? (
                  <video
                    autoPlay
                    playsInline
                    ref={(el) => {
                      if (el && participant.stream) {
                        el.srcObject = participant.stream;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div
                      className="w-24 h-24 rounded-full flex items-center justify-center text-white text-3xl font-semibold"
                      style={{ backgroundColor: participant.avatar }}
                    >
                      {participant.name.charAt(0)}
                    </div>
                  </div>
                )}
                <div className="absolute bottom-3 left-3 flex items-center gap-2">
                  <span className="bg-black/60 backdrop-blur-sm text-white px-3 py-1 rounded-md text-sm">
                    {participant.name}
                  </span>
                </div>
                <div className="absolute bottom-3 right-3">
                  {participant.isMuted && (
                    <div className="bg-red-500 p-1.5 rounded-full">
                      <MicOff className="w-4 h-4 text-white" />
                    </div>
                  )}
                </div>
                {participant.isSpeaking && (
                  <div className="absolute top-3 left-3">
                    <div className="flex items-center gap-1">
                      {[...Array(3)].map((_, i) => (
                        <motion.div
                          key={i}
                          animate={{ scaleY: [1, 1.5, 1] }}
                          transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                          className="w-1 h-3 bg-green-500 rounded-full"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Cursor Presence */}
        {cursors.map((cursor) => (
          <motion.div
            key={cursor.odUserId}
            animate={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
            transition={{ duration: 0.1 }}
            className="absolute pointer-events-none z-30"
            style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
          >
            <div
              className="w-4 h-4 rounded-full border-2 border-white"
              style={{ backgroundColor: cursor.color }}
            />
            <span
              className="ml-2 px-2 py-0.5 rounded text-xs text-white whitespace-nowrap"
              style={{ backgroundColor: cursor.color }}
            >
              {cursor.name}
            </span>
          </motion.div>
        ))}

        {/* Floating Reactions */}
        <AnimatePresence>
          {reactions.map((reaction) => (
            <motion.div
              key={reaction.id}
              initial={{ opacity: 1, y: '80vh', x: `${reaction.x}%` }}
              animate={{ opacity: 0, y: '20vh' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 3 }}
              className="absolute text-5xl pointer-events-none z-40"
              style={{ left: `${reaction.x}%` }}
            >
              {reaction.emoji}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Chat Panel */}
        <AnimatePresence>
          {showChat && (
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.2 }}
              className="absolute right-0 top-0 bottom-20 w-80 bg-white border-l border-gray-200 flex flex-col z-40"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900">Chat</h3>
                <button
                  onClick={() => setShowChat(false)}
                  className="p-1.5 hover:bg-gray-100 rounded-full"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                  <p className="text-gray-400 text-center text-sm">No messages yet</p>
                ) : (
                  messages.map((message) => (
                    <div key={message.id} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm text-gray-900">{message.user}</span>
                        <span className="text-xs text-gray-400">
                          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{message.text}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={sendMessage} className="p-4 border-t border-gray-200">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Participants Panel */}
        <AnimatePresence>
          {showParticipants && (
            <ParticipantPanel
              isOpen={showParticipants}
              onClose={() => setShowParticipants(false)}
              participants={[
                { id: 'you', name: displayName, avatar: '#0B5CFF', isMuted: !audioEnabled, isVideoOff: !videoEnabled, isHost: true, isSpeaking: false },
                ...participants,
              ]}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Control Bar */}
      <div className="h-20 bg-[#242424] flex items-center justify-center px-4 relative">
        <div className="flex items-center gap-2 bg-[#1a1a1a] rounded-full px-4 py-2">
          {/* Mute */}
          <button
            onClick={handleToggleMute}
            className={`p-3 rounded-full transition-colors ${
              !audioEnabled ? 'bg-red-600 hover:bg-red-700' : 'hover:bg-gray-700'
            }`}
            title={audioEnabled ? 'Mute (M)' : 'Unmute (M)'}
          >
            {!audioEnabled ? (
              <MicOff className="w-6 h-6 text-white" />
            ) : (
              <Mic className="w-6 h-6 text-white" />
            )}
          </button>

          {/* Video */}
          <button
            onClick={handleToggleVideo}
            className={`p-3 rounded-full transition-colors ${
              !videoEnabled ? 'bg-red-600 hover:bg-red-700' : 'hover:bg-gray-700'
            }`}
            title={videoEnabled ? 'Turn off camera (V)' : 'Turn on camera (V)'}
          >
            {!videoEnabled ? (
              <VideoOff className="w-6 h-6 text-white" />
            ) : (
              <Video className="w-6 h-6 text-white" />
            )}
          </button>

          {/* Screen Share */}
          <button
            onClick={handleScreenShare}
            className={`p-3 rounded-full transition-colors ${
              isScreenSharing ? 'bg-blue-600 hover:bg-blue-700' : 'hover:bg-gray-700'
            }`}
            title="Share screen"
          >
            <Monitor className="w-6 h-6 text-white" />
          </button>

          {/* Reactions */}
          <div className="relative">
            <button
              onClick={() => setShowReactions(!showReactions)}
              className="p-3 rounded-full hover:bg-gray-700 transition-colors"
              title="Reactions (R)"
            >
              <Smile className="w-6 h-6 text-white" />
            </button>
            <AnimatePresence>
              {showReactions && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg px-2 py-1 flex gap-1"
                >
                  {REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => sendReaction(emoji)}
                      className="p-2 hover:bg-gray-100 rounded-full text-xl transition-colors"
                    >
                      {emoji}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Chat */}
          <button
            onClick={() => { setShowChat(!showChat); setShowParticipants(false); }}
            className={`p-3 rounded-full transition-colors ${
              showChat ? 'bg-blue-600' : 'hover:bg-gray-700'
            }`}
            title="Chat (C)"
          >
            <MessageSquare className="w-6 h-6 text-white" />
          </button>

          {/* Participants */}
          <button
            onClick={() => { setShowParticipants(!showParticipants); setShowChat(false); }}
            className={`p-3 rounded-full transition-colors ${
              showParticipants ? 'bg-blue-600' : 'hover:bg-gray-700'
            }`}
            title="Participants"
          >
            <Users className="w-6 h-6 text-white" />
          </button>

          {/* Record */}
          <button
            onClick={handleRecording}
            className={`p-3 rounded-full transition-colors ${
              isRecording ? 'bg-red-600 hover:bg-red-700' : 'hover:bg-gray-700'
            }`}
            title={isRecording ? 'Stop recording' : 'Start recording'}
          >
            <Circle className={`w-6 h-6 ${isRecording ? 'text-white fill-white' : 'text-white'}`} />
          </button>

          {/* Leave */}
          <button
            onClick={leaveMeeting}
            className="p-3 bg-red-600 hover:bg-red-700 rounded-full transition-colors ml-2"
            title="Leave meeting"
          >
            <PhoneOff className="w-6 h-6 text-white" />
          </button>
        </div>

        {/* Keyboard Shortcuts Hint */}
        <div className="absolute right-4 bottom-1/2 translate-y-1/2 text-gray-500 text-xs hidden md:block">
          M: Mute | V: Video | R: Reactions | C: Chat
        </div>
      </div>
    </div>
  );
}

// Throttle helper function
function throttle<T extends (...args: any[]) => any>(func: T, limit: number): T {
  let inThrottle: boolean;
  return function(this: any, ...args: Parameters<T>) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  } as T;
}
