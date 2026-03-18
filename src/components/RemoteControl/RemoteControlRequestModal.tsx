import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, Shield, Clock, Check, X, AlertTriangle, MousePointer, Keyboard } from 'lucide-react';

interface ControlRequest {
  sessionId: string;
  hostSocketId: string;
  hostName: string;
  controlMode: 'full' | 'mouse-only' | 'view-only';
  permissions: {
    mouse: boolean;
    keyboard: boolean;
    fileTransfer: boolean;
  };
}

interface RemoteControlRequestModalProps {
  request: ControlRequest | null;
  onAccept: (sessionId: string, hostSocketId: string) => void;
  onDeny: (sessionId: string, hostSocketId: string) => void;
}

export const RemoteControlRequestModal: React.FC<RemoteControlRequestModalProps> = ({
  request,
  onAccept,
  onDeny
}) => {
  const [countdown, setCountdown] = useState(30);

  // Auto-deny after 30 seconds
  useEffect(() => {
    if (!request) {
      setCountdown(30);
      return;
    }

    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          onDeny(request.sessionId, request.hostSocketId);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [request, onDeny]);

  if (!request) return null;

  const getControlModeLabel = (mode: string) => {
    switch (mode) {
      case 'full': return 'Full Control (Mouse + Keyboard)';
      case 'mouse-only': return 'Mouse Control Only';
      case 'view-only': return 'View Only';
      default: return mode;
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                <Monitor size={32} />
              </div>
              <div>
                <h2 className="text-xl font-bold">Remote Control Request</h2>
                <p className="text-white/80">{request.hostName} wants to control your device</p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Warning */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm">
                  <p className="font-medium text-amber-800 mb-1">Important Security Notice</p>
                  <p className="text-amber-700">
                    The host will be able to control your mouse and keyboard. Only accept if you trust this person.
                  </p>
                </div>
              </div>
            </div>

            {/* Control Details */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Shield className="text-blue-600" size={20} />
                <div>
                  <p className="text-sm text-gray-500">Control Mode</p>
                  <p className="font-medium">{getControlModeLabel(request.controlMode)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex gap-2">
                  {request.permissions.mouse && (
                    <div className="flex items-center gap-1 text-sm bg-blue-100 text-blue-700 px-2 py-1 rounded">
                      <MousePointer size={14} />
                      Mouse
                    </div>
                  )}
                  {request.permissions.keyboard && (
                    <div className="flex items-center gap-1 text-sm bg-purple-100 text-purple-700 px-2 py-1 rounded">
                      <Keyboard size={14} />
                      Keyboard
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Clock className="text-gray-500" size={20} />
                <div>
                  <p className="text-sm text-gray-500">Session Duration</p>
                  <p className="font-medium">Maximum 10 minutes</p>
                </div>
              </div>
            </div>

            {/* Countdown */}
            <div className="text-center mb-6">
              <p className="text-sm text-gray-500">
                Auto-deny in <span className="font-bold text-amber-600">{countdown}</span> seconds
              </p>
              <div className="w-full h-2 bg-gray-200 rounded-full mt-2 overflow-hidden">
                <motion.div
                  initial={{ width: '100%' }}
                  animate={{ width: `${(countdown / 30) * 100}%` }}
                  className="h-full bg-amber-500 rounded-full"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => onDeny(request.sessionId, request.hostSocketId)}
                className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors text-gray-700"
              >
                <X size={20} />
                Deny
              </button>
              <button
                onClick={() => onAccept(request.sessionId, request.hostSocketId)}
                className="flex-1 py-3 px-4 bg-green-600 hover:bg-green-700 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors text-white"
              >
                <Check size={20} />
                Accept
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-3 text-center">
            <p className="text-xs text-gray-500">
              You can stop the control session at any time by clicking the STOP button
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default RemoteControlRequestModal;
