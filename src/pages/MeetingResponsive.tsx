import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useResponsive, useIsLowEndDevice } from '../hooks/useResponsive';
import {
  MeetingControlsResponsive,
  VideoGridResponsive,
  ChatPanelResponsive,
  ParticipantsPanelResponsive,
  ResponsiveModal,
  BottomSheet,
} from '../components/responsive';
import { Copy, Check, AlertCircle, Loader2 } from 'lucide-react';

interface Participant {
  id: string;
  name: string;
  avatar?: string;
  isMuted: boolean;
  isCameraOff: boolean;
  isSpeaking: boolean;
  isHost: boolean;
  isPinned?: boolean;
  stream?: MediaStream;
}

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  message: string;
  timestamp: Date;
  type: 'text' | 'image' | 'file';
}

export default function MeetingResponsive() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isMobile } = useResponsive();
  const isLowEnd = useIsLowEndDevice();

  // State
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isParticipantsOpen, setIsParticipantsOpen] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  // Media refs
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  // Chat messages
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      userId: 'system',
      userName: 'MeetSpace',
      message: 'Welcome to the meeting! 👋',
      timestamp: new Date(),
      type: 'text',
    },
  ]);

  // Demo participants
  const [participants, setParticipants] = useState<Participant[]>([
    {
      id: '2',
      name: 'Sarah Wilson',
      isMuted: false,
      isCameraOff: false,
      isSpeaking: false,
      isHost: false,
    },
    {
      id: '3',
      name: 'Mike Chen',
      isMuted: true,
      isCameraOff: true,
      isSpeaking: false,
      isHost: false,
    },
  ]);

  const [unreadMessages, setUnreadMessages] = useState(0);

  // Initialize media stream
  useEffect(() => {
    const initMedia = async () => {
      try {
        setIsLoading(true);
        
        // Request media with appropriate constraints for device
        const constraints: MediaStreamConstraints = {
          audio: true,
          video: isLowEnd 
            ? { width: 640, height: 480, frameRate: 15 }
            : isMobile
              ? { width: 1280, height: 720, frameRate: 24 }
              : { width: 1920, height: 1080, frameRate: 30 },
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        localStreamRef.current = stream;

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        setIsLoading(false);
      } catch (err) {
        console.error('Failed to get media:', err);
        setError('Unable to access camera or microphone. Please check permissions.');
        setIsLoading(false);
      }
    };

    initMedia();

    return () => {
      // Cleanup streams
      localStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [isMobile, isLowEnd]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'm':
          toggleMute();
          break;
        case 'v':
          toggleCamera();
          break;
        case 'c':
          setIsChatOpen((prev) => !prev);
          break;
        case 'r':
          setShowReactions(true);
          break;
        case 'escape':
          setIsChatOpen(false);
          setIsParticipantsOpen(false);
          setShowReactions(false);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Simulate speaking indicator
  useEffect(() => {
    const interval = setInterval(() => {
      setParticipants((prev) =>
        prev.map((p) => ({
          ...p,
          isSpeaking: !p.isMuted && Math.random() > 0.7,
        }))
      );
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Recording timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } else {
      setRecordingTime(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  // Demo auto messages
  useEffect(() => {
    const demoMessages = [
      'Hello everyone!',
      'Can everyone hear me?',
      'Let\'s get started',
      'Great point! 👍',
    ];

    const interval = setInterval(() => {
      if (!isChatOpen) {
        setUnreadMessages((prev) => prev + 1);
      }

      const randomParticipant = participants[Math.floor(Math.random() * participants.length)];
      const randomMessage = demoMessages[Math.floor(Math.random() * demoMessages.length)];

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          userId: randomParticipant.id,
          userName: randomParticipant.name,
          message: randomMessage,
          timestamp: new Date(),
          type: 'text',
        },
      ]);
    }, 15000);

    return () => clearInterval(interval);
  }, [isChatOpen, participants]);

  // Handlers
  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const newState = !prev;
      localStreamRef.current?.getAudioTracks().forEach((track) => {
        track.enabled = !newState;
      });
      return newState;
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setIsCameraOff((prev) => {
      const newState = !prev;
      localStreamRef.current?.getVideoTracks().forEach((track) => {
        track.enabled = !newState;
      });
      return newState;
    });
  }, []);

  const toggleScreenShare = useCallback(async () => {
    try {
      if (isScreenSharing) {
        screenStreamRef.current?.getTracks().forEach((track) => track.stop());
        screenStreamRef.current = null;
        setIsScreenSharing(false);
      } else {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        screenStreamRef.current = stream;
        setIsScreenSharing(true);

        // Handle when user stops sharing via browser UI
        stream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          screenStreamRef.current = null;
        };
      }
    } catch (err) {
      console.error('Screen share error:', err);
    }
  }, [isScreenSharing]);

  const toggleRecording = useCallback(() => {
    setIsRecording((prev) => !prev);
  }, []);

  const handleSendMessage = useCallback((message: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        userId: user?.id || 'local',
        userName: user?.name || 'You',
        message,
        timestamp: new Date(),
        type: 'text',
      },
    ]);
  }, [user]);

  const handlePinParticipant = useCallback((participantId: string) => {
    setParticipants((prev) =>
      prev.map((p) => ({
        ...p,
        isPinned: p.id === participantId ? !p.isPinned : false,
      }))
    );
  }, []);

  const handleLeaveMeeting = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    navigate('/dashboard');
  }, [navigate]);

  const copyMeetingId = useCallback(() => {
    navigator.clipboard.writeText(id || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [id]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-gray-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 size={48} className="text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-white text-lg font-medium">Joining meeting...</p>
          <p className="text-gray-400 text-sm mt-2">Setting up your camera and microphone</p>
        </motion.div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="fixed inset-0 bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 max-w-md text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} className="text-red-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Unable to join meeting</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 px-4 py-2.5 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-900 flex flex-col">
      {/* Top Bar */}
      <div className={`
        flex items-center justify-between bg-gray-800/80 backdrop-blur-sm border-b border-gray-700/50
        ${isMobile ? 'px-3 py-2' : 'px-6 py-3'}
      `}>
        {/* Left: Meeting info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:block">
            <h1 className="text-white font-medium truncate">Meeting Room</h1>
          </div>
          <button
            onClick={copyMeetingId}
            className="flex items-center gap-1.5 px-2 py-1 bg-gray-700/50 rounded-lg text-gray-300 text-sm hover:bg-gray-700 transition-colors"
          >
            <span className="truncate max-w-[100px] sm:max-w-none">{id}</span>
            {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
          </button>
        </div>

        {/* Center: Recording indicator */}
        <AnimatePresence>
          {isRecording && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-500/20 border border-red-500/50 rounded-full"
            >
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              <span className="text-red-400 text-sm font-medium">{formatTime(recordingTime)}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right: Connection status & Leave (desktop only) */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5 text-green-400 text-sm">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            Connected
          </div>
          {!isMobile && (
            <button
              onClick={() => setShowLeaveConfirm(true)}
              className="px-4 py-2 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors text-sm"
            >
              Leave
            </button>
          )}
        </div>
      </div>

      {/* Main content area */}
      <div className={`flex-1 overflow-hidden ${isMobile ? 'pb-20' : 'pb-24'}`}>
        <VideoGridResponsive
          participants={participants}
          localStream={localStreamRef.current || undefined}
          localUser={{
            name: user?.name || 'You',
            isMuted,
            isCameraOff,
          }}
          onPinParticipant={handlePinParticipant}
          screenShareStream={screenStreamRef.current || undefined}
          isScreenSharing={isScreenSharing}
        />
      </div>

      {/* Controls */}
      <MeetingControlsResponsive
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        isScreenSharing={isScreenSharing}
        isRecording={isRecording}
        isChatOpen={isChatOpen}
        isParticipantsOpen={isParticipantsOpen}
        isHandRaised={isHandRaised}
        participantCount={participants.length + 1}
        unreadMessages={unreadMessages}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
        onToggleScreenShare={toggleScreenShare}
        onToggleRecording={toggleRecording}
        onToggleChat={() => {
          setIsChatOpen(!isChatOpen);
          if (!isChatOpen) setUnreadMessages(0);
        }}
        onToggleParticipants={() => setIsParticipantsOpen(!isParticipantsOpen)}
        onToggleHandRaise={() => setIsHandRaised(!isHandRaised)}
        onOpenReactions={() => setShowReactions(true)}
        onOpenSettings={() => setShowSettings(true)}
        onLeaveMeeting={() => setShowLeaveConfirm(true)}
      />

      {/* Chat Panel */}
      <ChatPanelResponsive
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        messages={messages}
        onSendMessage={handleSendMessage}
        currentUserId={user?.id || 'local'}
      />

      {/* Participants Panel */}
      <ParticipantsPanelResponsive
        isOpen={isParticipantsOpen}
        onClose={() => setIsParticipantsOpen(false)}
        participants={[
          {
            id: 'local',
            name: user?.name || 'You',
            isMuted,
            isCameraOff,
            isHost: true,
          },
          ...participants,
        ]}
        currentUserId="local"
        isHost={true}
        onPinParticipant={handlePinParticipant}
      />

      {/* Reactions Bottom Sheet */}
      <BottomSheet
        isOpen={showReactions}
        onClose={() => setShowReactions(false)}
        title="Reactions"
      >
        <div className="grid grid-cols-4 gap-3">
          {['👍', '👏', '❤️', '🎉', '😂', '😮', '🔥', '💯'].map((emoji) => (
            <button
              key={emoji}
              onClick={() => {
                // Send reaction
                setShowReactions(false);
              }}
              className="text-4xl p-4 hover:bg-gray-100 rounded-xl transition-colors"
            >
              {emoji}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Settings Modal */}
      <ResponsiveModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title="Settings"
      >
        <div className="space-y-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-3">Audio</h3>
            <select className="w-full px-4 py-3 bg-gray-100 rounded-lg text-sm min-h-[44px]">
              <option>Default Microphone</option>
            </select>
          </div>
          <div>
            <h3 className="font-medium text-gray-900 mb-3">Video</h3>
            <select className="w-full px-4 py-3 bg-gray-100 rounded-lg text-sm min-h-[44px]">
              <option>Default Camera</option>
            </select>
          </div>
          <div>
            <h3 className="font-medium text-gray-900 mb-3">Video Quality</h3>
            <select className="w-full px-4 py-3 bg-gray-100 rounded-lg text-sm min-h-[44px]">
              <option>Auto</option>
              <option>720p</option>
              <option>480p</option>
              <option>360p</option>
            </select>
          </div>
        </div>
      </ResponsiveModal>

      {/* Leave Confirmation */}
      <ResponsiveModal
        isOpen={showLeaveConfirm}
        onClose={() => setShowLeaveConfirm(false)}
        title="Leave Meeting?"
        size="sm"
      >
        <p className="text-gray-600 mb-6">
          Are you sure you want to leave this meeting?
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setShowLeaveConfirm(false)}
            className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors min-h-[44px]"
          >
            Cancel
          </button>
          <button
            onClick={handleLeaveMeeting}
            className="flex-1 px-4 py-3 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors min-h-[44px]"
          >
            Leave
          </button>
        </div>
      </ResponsiveModal>
    </div>
  );
}
