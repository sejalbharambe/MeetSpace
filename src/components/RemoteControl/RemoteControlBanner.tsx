import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Monitor, StopCircle, Clock, Shield, MousePointer, Keyboard, Wifi } from 'lucide-react';

interface RemoteControlBannerProps {
  isBeingControlled: boolean;
  controllerName: string;
  sessionId: string;
  remainingTime: number;
  controlMode: string;
  permissions: {
    mouse: boolean;
    keyboard: boolean;
  };
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  latency: number;
  onStop: () => void;
  onUpdatePermissions: (permissions: { mouse?: boolean; keyboard?: boolean }) => void;
}

export const RemoteControlBanner: React.FC<RemoteControlBannerProps> = ({
  isBeingControlled,
  controllerName,
  remainingTime,
  permissions,
  quality,
  latency,
  onStop,
  onUpdatePermissions
}) => {
  const [showSettings, setShowSettings] = useState(false);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getQualityColor = () => {
    switch (quality) {
      case 'excellent': return 'text-green-400';
      case 'good': return 'text-blue-400';
      case 'fair': return 'text-yellow-400';
      case 'poor': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  if (!isBeingControlled) return null;

  return (
    <>
      {/* Red glowing border around screen */}
      <div className="fixed inset-0 pointer-events-none z-[90]">
        <div className="absolute inset-0 border-4 border-red-500 animate-pulse opacity-50" />
        <div className="absolute inset-1 border-2 border-red-400 opacity-30" />
      </div>

      {/* Top Banner */}
      <motion.div
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -100, opacity: 0 }}
        className="fixed top-0 left-0 right-0 z-[95] bg-gradient-to-r from-red-600 via-red-500 to-orange-500 shadow-lg"
      >
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Left - Status */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                <Monitor size={20} className="text-white" />
                <span className="text-white font-semibold">
                  Device Controlled by {controllerName}
                </span>
              </div>

              {/* Permissions indicators */}
              <div className="flex items-center gap-2">
                {permissions.mouse && (
                  <div className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded text-white text-sm">
                    <MousePointer size={14} />
                    Mouse
                  </div>
                )}
                {permissions.keyboard && (
                  <div className="flex items-center gap-1 bg-white/20 px-2 py-1 rounded text-white text-sm">
                    <Keyboard size={14} />
                    Keyboard
                  </div>
                )}
              </div>
            </div>

            {/* Center - Timer & Quality */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-white">
                <Clock size={18} />
                <span className="font-mono font-bold">{formatTime(remainingTime)}</span>
              </div>
              <div className="flex items-center gap-2">
                <Wifi size={18} className={getQualityColor()} />
                <span className="text-white/80 text-sm">{latency}ms</span>
              </div>
            </div>

            {/* Right - Controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors text-white"
              >
                <Shield size={18} />
              </button>
              <button
                onClick={onStop}
                className="flex items-center gap-2 bg-white text-red-600 px-4 py-2 rounded-lg font-bold hover:bg-gray-100 transition-colors"
              >
                <StopCircle size={18} />
                STOP CONTROL
              </button>
            </div>
          </div>

          {/* Settings dropdown */}
          {showSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-3 p-3 bg-white/10 rounded-lg"
            >
              <p className="text-white/80 text-sm mb-2">Control Permissions:</p>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permissions.mouse}
                    onChange={(e) => onUpdatePermissions({ mouse: e.target.checked })}
                    className="w-4 h-4 rounded"
                  />
                  Allow Mouse Control
                </label>
                <label className="flex items-center gap-2 text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permissions.keyboard}
                    onChange={(e) => onUpdatePermissions({ keyboard: e.target.checked })}
                    className="w-4 h-4 rounded"
                  />
                  Allow Keyboard Input
                </label>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </>
  );
};

export default RemoteControlBanner;
