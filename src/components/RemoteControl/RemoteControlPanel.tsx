import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Monitor, MousePointer, Keyboard, X,
  Shield, Clock, Wifi, Users, Settings,
  Hand, StopCircle, CheckCircle, AlertTriangle
} from 'lucide-react';

interface Participant {
  odSocketId: string;
  odName: string;
  odUserId: string;
}

interface ControlSession {
  sessionId: string;
  isHost: boolean;
  isTarget: boolean;
  hostName: string;
  targetUserName: string;
  controlMode: 'full' | 'mouse-only' | 'view-only';
  permissions: {
    mouse: boolean;
    keyboard: boolean;
    fileTransfer: boolean;
  };
  startedAt: Date;
  remainingTime: number;
  qualityMetrics: {
    latency: number;
    quality: 'excellent' | 'good' | 'fair' | 'poor';
  };
}

interface RemoteControlPanelProps {
  isHost: boolean;
  participants: Participant[];
  socket: any;
  onClose: () => void;
}

export const RemoteControlPanel: React.FC<RemoteControlPanelProps> = ({
  isHost,
  participants,
  socket,
  onClose
}) => {
  const [activeSession, setActiveSession] = useState<ControlSession | null>(null);
  const [pendingRequests, setPendingRequests] = useState<string[]>([]);
  const [controlMode, setControlMode] = useState<string>('full');
  const [permissions, setPermissions] = useState({
    mouse: true,
    keyboard: true,
    fileTransfer: false
  });

  // Generate session ID
  const generateSessionId = () => `RC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Request control from a participant
  const requestControl = (participant: Participant) => {
    const sessionId = generateSessionId();
    setPendingRequests(prev => [...prev, participant.odSocketId]);

    socket?.emit('remote-control-request', {
      targetSocketId: participant.odSocketId,
      sessionId,
      controlMode,
      permissions
    });
  };

  // Handle incoming control request
  useEffect(() => {
    if (!socket) return;

    socket.on('remote-control-request-received', (data: any) => {
      // Show request modal - handled by parent
      window.dispatchEvent(new CustomEvent('remote-control-request', { detail: data }));
    });

    socket.on('remote-control-granted', (data: any) => {
      setPendingRequests(prev => prev.filter(id => id !== data.targetSocketId));
      setActiveSession({
        sessionId: data.sessionId,
        isHost: true,
        isTarget: false,
        hostName: 'You',
        targetUserName: data.targetName,
        controlMode: controlMode as 'full' | 'mouse-only' | 'view-only',
        permissions,
        startedAt: new Date(),
        remainingTime: 600,
        qualityMetrics: { latency: 0, quality: 'good' }
      });
    });

    socket.on('remote-control-denied', (data: any) => {
      setPendingRequests(prev => prev.filter(id => id !== data.targetSocketId));
      // Show notification
    });

    socket.on('remote-control-stopped', () => {
      setActiveSession(null);
    });

    socket.on('remote-control-expired', () => {
      setActiveSession(null);
    });

    socket.on('remote-control-quality', (data: any) => {
      if (activeSession) {
        setActiveSession(prev => prev ? {
          ...prev,
          qualityMetrics: { latency: data.latency, quality: data.quality }
        } : null);
      }
    });

    return () => {
      socket.off('remote-control-request-received');
      socket.off('remote-control-granted');
      socket.off('remote-control-denied');
      socket.off('remote-control-stopped');
      socket.off('remote-control-expired');
      socket.off('remote-control-quality');
    };
  }, [socket, activeSession, controlMode, permissions]);

  // Timer for active session
  useEffect(() => {
    if (!activeSession) return;

    const timer = setInterval(() => {
      setActiveSession(prev => {
        if (!prev) return null;
        const newRemaining = prev.remainingTime - 1;
        if (newRemaining <= 0) {
          socket?.emit('remote-control-stop', { sessionId: prev.sessionId });
          return null;
        }
        return { ...prev, remainingTime: newRemaining };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSession, socket]);

  const stopControl = () => {
    if (activeSession) {
      socket?.emit('remote-control-stop', { sessionId: activeSession.sessionId });
      setActiveSession(null);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'text-green-500';
      case 'good': return 'text-blue-500';
      case 'fair': return 'text-yellow-500';
      case 'poor': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed right-0 top-0 h-full w-96 bg-white shadow-2xl z-50 flex flex-col"
    >
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between bg-gradient-to-r from-blue-600 to-purple-600">
        <div className="flex items-center gap-3 text-white">
          <Monitor size={24} />
          <h2 className="font-semibold text-lg">Remote Control</h2>
        </div>
        <button 
          onClick={onClose}
          className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
        >
          <X size={20} />
        </button>
      </div>

      {/* Active Session Banner */}
      <AnimatePresence>
        {activeSession && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-4"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                <span className="font-medium">Control Active</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock size={16} />
                <span>{formatTime(activeSession.remainingTime)}</span>
              </div>
            </div>
            
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-sm opacity-90">
                  {activeSession.isHost ? 'Controlling:' : 'Controlled by:'}
                </p>
                <p className="font-semibold">
                  {activeSession.isHost ? activeSession.targetUserName : activeSession.hostName}
                </p>
              </div>
              <div className={`flex items-center gap-1 ${getQualityColor(activeSession.qualityMetrics.quality)}`}>
                <Wifi size={16} />
                <span className="text-sm text-white">{activeSession.qualityMetrics.latency}ms</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={stopControl}
                className="flex-1 py-2 px-4 bg-red-500 hover:bg-red-600 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <StopCircle size={18} />
                Stop Control
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {/* Control Mode Selection */}
        {isHost && !activeSession && (
          <div className="mb-6">
            <h3 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
              <Settings size={18} />
              Control Mode
            </h3>
            <div className="space-y-2">
              {[
                { mode: 'full', label: 'Full Control', desc: 'Mouse + Keyboard', icon: Monitor },
                { mode: 'mouse-only', label: 'Mouse Only', desc: 'No keyboard input', icon: MousePointer },
                { mode: 'view-only', label: 'View Only', desc: 'No interaction', icon: Monitor }
              ].map(({ mode, label, desc, icon: Icon }) => (
                <button
                  key={mode}
                  onClick={() => setControlMode(mode as any)}
                  className={`w-full p-3 rounded-lg border-2 flex items-center gap-3 transition-all ${
                    controlMode === mode 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Icon size={20} className={controlMode === mode ? 'text-blue-600' : 'text-gray-400'} />
                  <div className="text-left">
                    <p className={`font-medium ${controlMode === mode ? 'text-blue-600' : 'text-gray-700'}`}>
                      {label}
                    </p>
                    <p className="text-sm text-gray-500">{desc}</p>
                  </div>
                  {controlMode === mode && (
                    <CheckCircle size={20} className="text-blue-600 ml-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Permissions */}
        {isHost && !activeSession && controlMode !== 'view-only' && (
          <div className="mb-6">
            <h3 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
              <Shield size={18} />
              Permissions
            </h3>
            <div className="space-y-2">
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-3">
                  <MousePointer size={18} className="text-gray-500" />
                  <span>Mouse Control</span>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.mouse}
                  onChange={(e) => setPermissions(p => ({ ...p, mouse: e.target.checked }))}
                  className="w-5 h-5 text-blue-600 rounded"
                  disabled={controlMode === 'view-only'}
                />
              </label>
              <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-3">
                  <Keyboard size={18} className="text-gray-500" />
                  <span>Keyboard Input</span>
                </div>
                <input
                  type="checkbox"
                  checked={permissions.keyboard}
                  onChange={(e) => setPermissions(p => ({ ...p, keyboard: e.target.checked }))}
                  className="w-5 h-5 text-blue-600 rounded"
                  disabled={controlMode !== 'full'}
                />
              </label>
            </div>
          </div>
        )}

        {/* Participants List */}
        {isHost && !activeSession && (
          <div>
            <h3 className="font-medium text-gray-700 mb-3 flex items-center gap-2">
              <Users size={18} />
              Participants
            </h3>
            {participants.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Users size={40} className="mx-auto mb-2 opacity-50" />
                <p>No other participants</p>
              </div>
            ) : (
              <div className="space-y-2">
                {participants.map((participant) => (
                  <div
                    key={participant.odSocketId}
                    className="p-3 bg-gray-50 rounded-lg flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                        {participant.odName.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium">{participant.odName}</span>
                    </div>
                    <button
                      onClick={() => requestControl(participant)}
                      disabled={pendingRequests.includes(participant.odSocketId)}
                      className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-all ${
                        pendingRequests.includes(participant.odSocketId)
                          ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {pendingRequests.includes(participant.odSocketId) ? (
                        <>
                          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                          Pending
                        </>
                      ) : (
                        <>
                          <Hand size={16} />
                          Request
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Not Host Message */}
        {!isHost && !activeSession && (
          <div className="text-center py-12">
            <Shield size={48} className="mx-auto mb-4 text-gray-300" />
            <h3 className="font-medium text-gray-700 mb-2">Remote Control</h3>
            <p className="text-gray-500 text-sm">
              Only the meeting host can request remote control of participants' devices.
            </p>
          </div>
        )}
      </div>

      {/* Security Notice */}
      <div className="p-4 bg-amber-50 border-t border-amber-100">
        <div className="flex items-start gap-3">
          <AlertTriangle size={20} className="text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-amber-800">Security Notice</p>
            <p className="text-amber-700">
              Remote control requires explicit permission. Sessions are logged and limited to 10 minutes.
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default RemoteControlPanel;
