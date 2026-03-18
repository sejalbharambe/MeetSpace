import { useState, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Monitor,
  MessageCircle,
  Users,
  Hand,
  MoreHorizontal,
  PhoneOff,
  Settings,
  Smile,
  CircleDot,
  Grid3X3,
  Maximize,
  ChevronUp,
} from 'lucide-react';
import { useResponsive } from '../../hooks/useResponsive';

interface MeetingControlsProps {
  isMuted: boolean;
  isCameraOff: boolean;
  isScreenSharing: boolean;
  isRecording: boolean;
  isChatOpen: boolean;
  isParticipantsOpen: boolean;
  isHandRaised: boolean;
  participantCount: number;
  unreadMessages: number;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onToggleScreenShare: () => void;
  onToggleRecording: () => void;
  onToggleChat: () => void;
  onToggleParticipants: () => void;
  onToggleHandRaise: () => void;
  onOpenReactions: () => void;
  onOpenSettings: () => void;
  onLeaveMeeting: () => void;
  onToggleFullscreen?: () => void;
  onToggleGridView?: () => void;
}

// Memoized control button for performance
const ControlButton = memo(({
  icon: Icon,
  label,
  isActive,
  isDestructive,
  badge,
  onClick,
  size = 'normal',
}: {
  icon: typeof Mic;
  label: string;
  isActive?: boolean;
  isDestructive?: boolean;
  badge?: number;
  onClick: () => void;
  size?: 'normal' | 'large';
}) => {
  const { isMobile } = useResponsive();
  
  const buttonSize = size === 'large' || isMobile ? 'w-14 h-14' : 'w-12 h-12';
  const iconSize = size === 'large' || isMobile ? 24 : 20;

  return (
    <motion.button
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`
        relative ${buttonSize} rounded-full flex items-center justify-center transition-all
        ${isDestructive 
          ? 'bg-red-500 hover:bg-red-600 text-white' 
          : isActive 
            ? 'bg-blue-500 hover:bg-blue-600 text-white' 
            : 'bg-gray-700/80 hover:bg-gray-600 text-white'
        }
      `}
      title={label}
    >
      <Icon size={iconSize} />
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </motion.button>
  );
});

ControlButton.displayName = 'ControlButton';

// More menu for mobile
function MobileMoreMenu({
  isOpen,
  onClose,
  onToggleRecording,
  onOpenSettings,
  onToggleFullscreen,
  onToggleGridView,
  isRecording,
}: {
  isOpen: boolean;
  onClose: () => void;
  onToggleRecording: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen?: () => void;
  onToggleGridView?: () => void;
  isRecording: boolean;
}) {
  const menuItems = [
    { icon: CircleDot, label: isRecording ? 'Stop Recording' : 'Start Recording', onClick: onToggleRecording, isActive: isRecording },
    { icon: Settings, label: 'Settings', onClick: onOpenSettings },
    { icon: Grid3X3, label: 'Grid View', onClick: onToggleGridView },
    { icon: Maximize, label: 'Fullscreen', onClick: onToggleFullscreen },
  ].filter(item => item.onClick);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 z-40"
            onClick={onClose}
          />
          
          {/* Menu */}
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-24 left-4 right-4 bg-gray-800 rounded-2xl p-2 z-50 safe-area-bottom"
          >
            {menuItems.map((item, index) => (
              <button
                key={index}
                onClick={() => {
                  item.onClick?.();
                  onClose();
                }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors
                  ${item.isActive ? 'bg-blue-500/20 text-blue-400' : 'text-white hover:bg-gray-700'}
                `}
              >
                <item.icon size={20} />
                <span className="font-medium">{item.label}</span>
              </button>
            ))}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function MeetingControlsResponsive(props: MeetingControlsProps) {
  const { isMobile, isTablet } = useResponsive();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Mobile: Sticky bottom bar with essential controls
  if (isMobile) {
    return (
      <>
        <MobileMoreMenu
          isOpen={showMoreMenu}
          onClose={() => setShowMoreMenu(false)}
          onToggleRecording={props.onToggleRecording}
          onOpenSettings={props.onOpenSettings}
          onToggleFullscreen={props.onToggleFullscreen}
          onToggleGridView={props.onToggleGridView}
          isRecording={props.isRecording}
        />
        
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur-lg border-t border-gray-800 px-4 py-3 z-30 safe-area-bottom"
        >
          <div className="flex items-center justify-between max-w-lg mx-auto">
            {/* Mic */}
            <ControlButton
              icon={props.isMuted ? MicOff : Mic}
              label={props.isMuted ? 'Unmute' : 'Mute'}
              isActive={!props.isMuted}
              onClick={props.onToggleMute}
              size="large"
            />

            {/* Camera */}
            <ControlButton
              icon={props.isCameraOff ? VideoOff : Video}
              label={props.isCameraOff ? 'Turn on camera' : 'Turn off camera'}
              isActive={!props.isCameraOff}
              onClick={props.onToggleCamera}
              size="large"
            />

            {/* Chat */}
            <ControlButton
              icon={MessageCircle}
              label="Chat"
              isActive={props.isChatOpen}
              badge={props.unreadMessages}
              onClick={props.onToggleChat}
              size="large"
            />

            {/* Participants */}
            <ControlButton
              icon={Users}
              label="Participants"
              isActive={props.isParticipantsOpen}
              badge={props.participantCount}
              onClick={props.onToggleParticipants}
              size="large"
            />

            {/* More */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowMoreMenu(true)}
              className="w-14 h-14 rounded-full bg-gray-700/80 hover:bg-gray-600 text-white flex items-center justify-center"
            >
              <ChevronUp size={24} />
            </motion.button>

            {/* Leave */}
            <ControlButton
              icon={PhoneOff}
              label="Leave"
              isDestructive
              onClick={props.onLeaveMeeting}
              size="large"
            />
          </div>
        </motion.div>
      </>
    );
  }

  // Tablet: Floating bar with more controls
  if (isTablet) {
    return (
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900/95 backdrop-blur-lg rounded-2xl px-4 py-3 z-30 shadow-2xl"
      >
        <div className="flex items-center gap-2">
          <ControlButton
            icon={props.isMuted ? MicOff : Mic}
            label={props.isMuted ? 'Unmute' : 'Mute'}
            isActive={!props.isMuted}
            onClick={props.onToggleMute}
          />
          <ControlButton
            icon={props.isCameraOff ? VideoOff : Video}
            label={props.isCameraOff ? 'Turn on camera' : 'Turn off camera'}
            isActive={!props.isCameraOff}
            onClick={props.onToggleCamera}
          />
          <ControlButton
            icon={Monitor}
            label="Share screen"
            isActive={props.isScreenSharing}
            onClick={props.onToggleScreenShare}
          />
          
          <div className="w-px h-8 bg-gray-600 mx-1" />
          
          <ControlButton
            icon={MessageCircle}
            label="Chat"
            isActive={props.isChatOpen}
            badge={props.unreadMessages}
            onClick={props.onToggleChat}
          />
          <ControlButton
            icon={Users}
            label="Participants"
            badge={props.participantCount}
            onClick={props.onToggleParticipants}
          />
          <ControlButton
            icon={Smile}
            label="Reactions"
            onClick={props.onOpenReactions}
          />
          <ControlButton
            icon={Hand}
            label="Raise hand"
            isActive={props.isHandRaised}
            onClick={props.onToggleHandRaise}
          />
          <ControlButton
            icon={MoreHorizontal}
            label="More"
            onClick={() => setShowMoreMenu(true)}
          />
          
          <div className="w-px h-8 bg-gray-600 mx-1" />
          
          <ControlButton
            icon={PhoneOff}
            label="Leave"
            isDestructive
            onClick={props.onLeaveMeeting}
          />
        </div>
      </motion.div>
    );
  }

  // Desktop/Laptop: Full floating bar
  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-gray-900/95 backdrop-blur-lg rounded-2xl px-6 py-3 z-30 shadow-2xl"
    >
      <div className="flex items-center gap-3">
        {/* Audio Controls */}
        <div className="flex items-center gap-2">
          <ControlButton
            icon={props.isMuted ? MicOff : Mic}
            label={props.isMuted ? 'Unmute (M)' : 'Mute (M)'}
            isActive={!props.isMuted}
            onClick={props.onToggleMute}
          />
          <ControlButton
            icon={props.isCameraOff ? VideoOff : Video}
            label={props.isCameraOff ? 'Turn on camera (V)' : 'Turn off camera (V)'}
            isActive={!props.isCameraOff}
            onClick={props.onToggleCamera}
          />
        </div>

        <div className="w-px h-10 bg-gray-600" />

        {/* Screen & Recording */}
        <div className="flex items-center gap-2">
          <ControlButton
            icon={Monitor}
            label="Share screen"
            isActive={props.isScreenSharing}
            onClick={props.onToggleScreenShare}
          />
          <ControlButton
            icon={CircleDot}
            label={props.isRecording ? 'Stop recording' : 'Start recording'}
            isActive={props.isRecording}
            onClick={props.onToggleRecording}
          />
        </div>

        <div className="w-px h-10 bg-gray-600" />

        {/* Engagement */}
        <div className="flex items-center gap-2">
          <ControlButton
            icon={MessageCircle}
            label="Chat (C)"
            isActive={props.isChatOpen}
            badge={props.unreadMessages}
            onClick={props.onToggleChat}
          />
          <ControlButton
            icon={Users}
            label="Participants"
            badge={props.participantCount}
            onClick={props.onToggleParticipants}
          />
          <ControlButton
            icon={Smile}
            label="Reactions (R)"
            onClick={props.onOpenReactions}
          />
          <ControlButton
            icon={Hand}
            label="Raise hand"
            isActive={props.isHandRaised}
            onClick={props.onToggleHandRaise}
          />
        </div>

        <div className="w-px h-10 bg-gray-600" />

        {/* Settings & Leave */}
        <div className="flex items-center gap-2">
          <ControlButton
            icon={Settings}
            label="Settings"
            onClick={props.onOpenSettings}
          />
          <ControlButton
            icon={PhoneOff}
            label="Leave meeting"
            isDestructive
            onClick={props.onLeaveMeeting}
          />
        </div>
      </div>
    </motion.div>
  );
}

export default memo(MeetingControlsResponsive);
