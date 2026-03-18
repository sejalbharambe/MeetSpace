import { motion } from 'framer-motion';
import { X, Mic, MicOff, Video, VideoOff, Crown } from 'lucide-react';

interface Participant {
  id: string;
  name: string;
  avatar: string;
  isMuted: boolean;
  isVideoOff: boolean;
  isHost: boolean;
  isSpeaking: boolean;
}

interface ParticipantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  participants: Participant[];
}

export default function ParticipantPanel({ isOpen, onClose, participants }: ParticipantPanelProps) {
  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="absolute right-0 top-0 bottom-20 w-80 bg-white border-l border-gray-200 flex flex-col z-40"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="font-semibold text-gray-900">
          Participants ({participants.length})
        </h3>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-gray-100 rounded-full transition-colors"
        >
          <X className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      {/* Participant List */}
      <div className="flex-1 overflow-y-auto p-2">
        {participants.map((participant) => (
          <motion.div
            key={participant.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors ${
              participant.isSpeaking ? 'bg-green-50' : ''
            }`}
          >
            {/* Avatar */}
            <div className="relative">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                  participant.isSpeaking ? 'ring-2 ring-green-500 ring-offset-2' : ''
                }`}
                style={{ backgroundColor: participant.avatar }}
              >
                {participant.name.charAt(0).toUpperCase()}
              </div>
              {participant.isHost && (
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                  <Crown className="w-3 h-3 text-white" />
                </div>
              )}
            </div>

            {/* Name */}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">
                {participant.name}
                {participant.isHost && (
                  <span className="ml-2 text-xs text-yellow-600 font-normal">(Host)</span>
                )}
              </p>
              {participant.isSpeaking && (
                <p className="text-xs text-green-600">Speaking...</p>
              )}
            </div>

            {/* Status Icons */}
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-full ${participant.isMuted ? 'bg-red-100' : 'bg-gray-100'}`}>
                {participant.isMuted ? (
                  <MicOff className="w-4 h-4 text-red-500" />
                ) : (
                  <Mic className="w-4 h-4 text-gray-600" />
                )}
              </div>
              <div className={`p-1.5 rounded-full ${participant.isVideoOff ? 'bg-red-100' : 'bg-gray-100'}`}>
                {participant.isVideoOff ? (
                  <VideoOff className="w-4 h-4 text-red-500" />
                ) : (
                  <Video className="w-4 h-4 text-gray-600" />
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <button className="w-full py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
          Invite participants
        </button>
      </div>
    </motion.div>
  );
}
