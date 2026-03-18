import { memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, MicOff, Video, VideoOff, Crown, MoreVertical, UserMinus, Pin } from 'lucide-react';
import { useResponsive } from '../../hooks/useResponsive';

interface Participant {
  id: string;
  name: string;
  avatar?: string;
  isMuted: boolean;
  isCameraOff: boolean;
  isHost: boolean;
  isSpeaking?: boolean;
}

interface ParticipantsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
  currentUserId: string;
  isHost: boolean;
  onMuteParticipant?: (id: string) => void;
  onRemoveParticipant?: (id: string) => void;
  onPinParticipant?: (id: string) => void;
}

const ParticipantRow = memo(({
  participant,
  isCurrentUser,
  isHost,
  canManage,
  onMute,
  onRemove,
  onPin,
}: {
  participant: Participant;
  isCurrentUser: boolean;
  isHost: boolean;
  canManage: boolean;
  onMute?: () => void;
  onRemove?: () => void;
  onPin?: () => void;
}) => {
  const { isMobile } = useResponsive();

  const initials = participant.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`
        flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors
        ${participant.isSpeaking ? 'bg-green-50' : ''}
      `}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          {participant.avatar ? (
            <img
              src={participant.avatar}
              alt={participant.name}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
              {initials}
            </div>
          )}
          {participant.isSpeaking && !participant.isMuted && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
          )}
        </div>

        {/* Name and badges */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-900 truncate text-sm">
              {participant.name}
              {isCurrentUser && ' (You)'}
            </span>
            {participant.isHost && (
              <Crown size={14} className="text-yellow-500 flex-shrink-0" />
            )}
          </div>
          {isHost && !participant.isHost && (
            <p className="text-xs text-gray-500">Participant</p>
          )}
        </div>
      </div>

      {/* Status icons */}
      <div className="flex items-center gap-1">
        {/* Mic status */}
        <div className={`
          w-8 h-8 rounded-full flex items-center justify-center
          ${participant.isMuted ? 'text-red-500' : 'text-gray-500'}
        `}>
          {participant.isMuted ? <MicOff size={16} /> : <Mic size={16} />}
        </div>

        {/* Camera status */}
        <div className={`
          w-8 h-8 rounded-full flex items-center justify-center
          ${participant.isCameraOff ? 'text-red-500' : 'text-gray-500'}
        `}>
          {participant.isCameraOff ? <VideoOff size={16} /> : <Video size={16} />}
        </div>

        {/* Actions menu for host */}
        {canManage && !isCurrentUser && (
          <div className="relative group">
            <button className="w-8 h-8 rounded-full hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors touch-target">
              <MoreVertical size={16} />
            </button>
            
            {/* Dropdown */}
            <div className={`
              absolute ${isMobile ? 'right-0' : 'right-0'} top-full mt-1 w-40 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-10
              opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all
            `}>
              <button
                onClick={onMute}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                {participant.isMuted ? <Mic size={14} /> : <MicOff size={14} />}
                {participant.isMuted ? 'Ask to unmute' : 'Mute'}
              </button>
              <button
                onClick={onPin}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <Pin size={14} />
                Pin
              </button>
              <button
                onClick={onRemove}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <UserMinus size={14} />
                Remove
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
});

ParticipantRow.displayName = 'ParticipantRow';

export function ParticipantsPanelResponsive({
  isOpen,
  onClose,
  participants,
  currentUserId,
  isHost,
  onMuteParticipant,
  onRemoveParticipant,
  onPinParticipant,
}: ParticipantsPanelProps) {
  const { isMobile, isTablet } = useResponsive();

  // Sort: host first, then current user, then alphabetically
  const sortedParticipants = [...participants].sort((a, b) => {
    if (a.isHost && !b.isHost) return -1;
    if (!a.isHost && b.isHost) return 1;
    if (a.id === currentUserId) return -1;
    if (b.id === currentUserId) return 1;
    return a.name.localeCompare(b.name);
  });

  // Panel animation variants
  const panelVariants = isMobile
    ? {
        hidden: { y: '100%' },
        visible: { y: 0 },
      }
    : {
        hidden: { x: '100%', opacity: 0 },
        visible: { x: 0, opacity: 1 },
      };

  const panelClasses = isMobile
    ? 'fixed inset-0 z-50 bg-white flex flex-col'
    : isTablet
      ? 'fixed right-0 top-0 bottom-0 w-80 bg-white shadow-2xl flex flex-col z-40'
      : 'fixed right-0 top-0 bottom-0 w-96 bg-white shadow-2xl flex flex-col z-40';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop for tablet */}
          {isTablet && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/20 z-30"
              onClick={onClose}
            />
          )}

          <motion.div
            initial="hidden"
            animate="visible"
            exit="hidden"
            variants={panelVariants}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={panelClasses}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 flex-shrink-0">
              <div>
                <h2 className="font-semibold text-gray-900">Participants</h2>
                <p className="text-sm text-gray-500">{participants.length} in meeting</p>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 transition-colors touch-target"
              >
                <X size={20} />
              </button>
            </div>

            {/* Search (desktop only) */}
            {!isMobile && (
              <div className="px-4 py-2 border-b border-gray-100">
                <input
                  type="text"
                  placeholder="Search participants..."
                  className="w-full px-4 py-2 bg-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            )}

            {/* Participants list */}
            <div className="flex-1 overflow-y-auto px-2 py-2">
              {sortedParticipants.map((participant) => (
                <ParticipantRow
                  key={participant.id}
                  participant={participant}
                  isCurrentUser={participant.id === currentUserId}
                  isHost={participant.isHost}
                  canManage={isHost}
                  onMute={() => onMuteParticipant?.(participant.id)}
                  onRemove={() => onRemoveParticipant?.(participant.id)}
                  onPin={() => onPinParticipant?.(participant.id)}
                />
              ))}
            </div>

            {/* Footer actions (host only) */}
            {isHost && (
              <div className={`p-4 border-t border-gray-100 flex-shrink-0 ${isMobile ? 'safe-area-bottom' : ''}`}>
                <div className="flex gap-2">
                  <button className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors min-h-[44px]">
                    Mute All
                  </button>
                  <button className="flex-1 px-4 py-2.5 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors min-h-[44px]">
                    Invite
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export default memo(ParticipantsPanelResponsive);
