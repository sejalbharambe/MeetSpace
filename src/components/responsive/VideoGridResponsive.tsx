import { memo, useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, Pin, MoreVertical, Maximize2 } from 'lucide-react';
import { useResponsive, useIsLowEndDevice } from '../../hooks/useResponsive';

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

interface VideoGridProps {
  participants: Participant[];
  localStream?: MediaStream;
  localUser: {
    name: string;
    isMuted: boolean;
    isCameraOff: boolean;
  };
  onPinParticipant?: (id: string) => void;
  screenShareStream?: MediaStream;
  isScreenSharing?: boolean;
}

// Optimized video tile component
const VideoTile = memo(({
  participant,
  stream,
  isLocal,
  isLargeView,
  isLowEnd,
  onPin,
}: {
  participant: Participant & { name: string };
  stream?: MediaStream;
  isLocal?: boolean;
  isLargeView?: boolean;
  isLowEnd: boolean;
  onPin?: () => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showControls, setShowControls] = useState(false);
  const { isMobile } = useResponsive();

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const initials = participant.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`
        relative bg-gray-800 rounded-xl overflow-hidden
        ${participant.isSpeaking && !participant.isMuted ? 'ring-2 ring-green-500' : ''}
        ${participant.isPinned ? 'ring-2 ring-blue-500' : ''}
        ${isLargeView ? 'min-h-[300px]' : 'min-h-[120px]'}
      `}
      onMouseEnter={() => !isMobile && setShowControls(true)}
      onMouseLeave={() => !isMobile && setShowControls(false)}
      onTouchStart={() => isMobile && setShowControls(!showControls)}
    >
      {/* Video or Avatar */}
      {!participant.isCameraOff && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={`
            w-full h-full object-cover video-optimized
            ${isLocal ? 'transform scale-x-[-1]' : ''}
          `}
          style={{
            // Performance optimizations for low-end devices
            imageRendering: isLowEnd ? 'pixelated' : 'auto',
          }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-700 to-gray-800">
          {participant.avatar ? (
            <img
              src={participant.avatar}
              alt={participant.name}
              className="w-20 h-20 rounded-full object-cover"
            />
          ) : (
            <div className={`
              ${isLargeView ? 'w-24 h-24 text-3xl' : 'w-14 h-14 text-lg'}
              rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold
            `}>
              {initials}
            </div>
          )}
        </div>
      )}

      {/* Speaking indicator */}
      {participant.isSpeaking && !participant.isMuted && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-green-500" />
        </div>
      )}

      {/* Name and status bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 sm:p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`text-white font-medium truncate ${isMobile ? 'text-xs' : 'text-sm'}`}>
              {participant.name}
              {isLocal && ' (You)'}
            </span>
            {participant.isHost && (
              <span className="px-1.5 py-0.5 bg-blue-500/80 text-white text-[10px] rounded font-medium">
                Host
              </span>
            )}
          </div>
          <div className={`
            flex items-center justify-center rounded-full
            ${participant.isMuted ? 'bg-red-500/80' : 'bg-gray-700/80'}
            ${isMobile ? 'w-6 h-6' : 'w-7 h-7'}
          `}>
            {participant.isMuted ? (
              <MicOff size={isMobile ? 12 : 14} className="text-white" />
            ) : (
              <Mic size={isMobile ? 12 : 14} className="text-white" />
            )}
          </div>
        </div>
      </div>

      {/* Hover/Touch controls */}
      {showControls && !isLocal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute top-2 right-2 flex gap-1"
        >
          <button
            onClick={onPin}
            className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors touch-target"
          >
            <Pin size={14} />
          </button>
          <button className="w-8 h-8 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors touch-target">
            <MoreVertical size={14} />
          </button>
        </motion.div>
      )}

      {/* Pinned indicator */}
      {participant.isPinned && (
        <div className="absolute top-2 left-2 px-2 py-1 bg-blue-500/80 rounded text-white text-xs flex items-center gap-1">
          <Pin size={10} />
          Pinned
        </div>
      )}
    </motion.div>
  );
});

VideoTile.displayName = 'VideoTile';

// Screen share view
const ScreenShareView = memo(({
  stream,
  sharerName,
  onExpand,
}: {
  stream: MediaStream;
  sharerName: string;
  onExpand?: () => void;
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative bg-gray-900 rounded-xl overflow-hidden flex-1">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-contain"
      />
      <div className="absolute bottom-3 left-3 px-3 py-1.5 bg-blue-500/90 rounded-lg text-white text-sm font-medium">
        {sharerName}'s screen
      </div>
      {onExpand && (
        <button
          onClick={onExpand}
          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 flex items-center justify-center text-white transition-colors"
        >
          <Maximize2 size={18} />
        </button>
      )}
    </div>
  );
});

ScreenShareView.displayName = 'ScreenShareView';

export function VideoGridResponsive({
  participants,
  localStream,
  localUser,
  onPinParticipant,
  screenShareStream,
  isScreenSharing,
}: VideoGridProps) {
  const { isMobile, isTablet } = useResponsive();
  const isLowEnd = useIsLowEndDevice();

  // Find pinned participant
  const pinnedParticipant = participants.find((p) => p.isPinned);
  
  // Calculate grid layout based on participant count and device
  const getGridClass = () => {
    const count = participants.length + 1; // +1 for local user
    
    if (screenShareStream) {
      // Screen share active - show screen share prominently with participant strip
      return 'flex flex-col gap-2';
    }

    if (pinnedParticipant) {
      // Pinned view - one large, rest in strip
      return 'flex flex-col gap-2';
    }

    // Grid view based on count and device
    if (isMobile) {
      if (count === 1) return 'grid grid-cols-1';
      if (count === 2) return 'grid grid-cols-1 grid-rows-2';
      return 'grid grid-cols-2 auto-rows-fr';
    }

    if (isTablet) {
      if (count <= 2) return 'grid grid-cols-2';
      if (count <= 4) return 'grid grid-cols-2 grid-rows-2';
      return 'grid grid-cols-3 auto-rows-fr';
    }

    // Desktop/Laptop
    if (count === 1) return 'grid grid-cols-1';
    if (count === 2) return 'grid grid-cols-2';
    if (count <= 4) return 'grid grid-cols-2 grid-rows-2';
    if (count <= 6) return 'grid grid-cols-3 grid-rows-2';
    if (count <= 9) return 'grid grid-cols-3 grid-rows-3';
    return 'grid grid-cols-4 auto-rows-fr';
  };

  // Limit visible participants on mobile for performance
  const maxVisibleParticipants = isMobile ? 4 : isTablet ? 6 : 12;
  const visibleParticipants = participants.slice(0, maxVisibleParticipants);
  const hiddenCount = participants.length - visibleParticipants.length;

  // Local user as participant
  const localParticipant: Participant = {
    id: 'local',
    name: localUser.name,
    isMuted: localUser.isMuted,
    isCameraOff: localUser.isCameraOff,
    isSpeaking: false,
    isHost: false,
  };

  // Screen share layout
  if (screenShareStream) {
    return (
      <div className={`h-full w-full flex ${isMobile ? 'flex-col' : 'gap-3'} p-2 sm:p-4`}>
        <ScreenShareView
          stream={screenShareStream}
          sharerName={isScreenSharing ? localUser.name : 'Participant'}
        />
        <div className={`
          ${isMobile ? 'flex gap-2 overflow-x-auto py-2 flex-shrink-0' : 'w-48 flex flex-col gap-2 overflow-y-auto'}
        `}>
          <div className={isMobile ? 'flex-shrink-0 w-32' : ''}>
            <VideoTile
              participant={localParticipant}
              stream={localStream}
              isLocal
              isLowEnd={isLowEnd}
            />
          </div>
          {visibleParticipants.map((p) => (
            <div key={p.id} className={isMobile ? 'flex-shrink-0 w-32' : ''}>
              <VideoTile
                participant={p}
                stream={p.stream}
                isLowEnd={isLowEnd}
                onPin={() => onPinParticipant?.(p.id)}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Pinned layout
  if (pinnedParticipant) {
    return (
      <div className="h-full w-full flex flex-col gap-2 p-2 sm:p-4">
        <div className="flex-1">
          <VideoTile
            participant={pinnedParticipant}
            stream={pinnedParticipant.stream}
            isLargeView
            isLowEnd={isLowEnd}
            onPin={() => onPinParticipant?.(pinnedParticipant.id)}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto py-2">
          <div className="flex-shrink-0 w-32 sm:w-40">
            <VideoTile
              participant={localParticipant}
              stream={localStream}
              isLocal
              isLowEnd={isLowEnd}
            />
          </div>
          {visibleParticipants
            .filter((p) => p.id !== pinnedParticipant.id)
            .map((p) => (
              <div key={p.id} className="flex-shrink-0 w-32 sm:w-40">
                <VideoTile
                  participant={p}
                  stream={p.stream}
                  isLowEnd={isLowEnd}
                  onPin={() => onPinParticipant?.(p.id)}
                />
              </div>
            ))}
        </div>
      </div>
    );
  }

  // Standard grid layout
  return (
    <div className={`h-full w-full p-2 sm:p-4 ${getGridClass()} gap-2 sm:gap-3`}>
      {/* Local user */}
      <VideoTile
        participant={localParticipant}
        stream={localStream}
        isLocal
        isLargeView={participants.length === 0}
        isLowEnd={isLowEnd}
      />

      {/* Other participants */}
      {visibleParticipants.map((p) => (
        <VideoTile
          key={p.id}
          participant={p}
          stream={p.stream}
          isLowEnd={isLowEnd}
          onPin={() => onPinParticipant?.(p.id)}
        />
      ))}

      {/* Hidden participants indicator */}
      {hiddenCount > 0 && (
        <div className="bg-gray-800 rounded-xl flex items-center justify-center min-h-[120px]">
          <span className="text-white text-lg font-medium">+{hiddenCount} more</span>
        </div>
      )}
    </div>
  );
}

export default memo(VideoGridResponsive);
