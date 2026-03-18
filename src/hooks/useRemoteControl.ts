import { useState, useEffect, useCallback } from 'react';
import { Socket } from 'socket.io-client';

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

interface ActiveSession {
  sessionId: string;
  isHost: boolean;
  isTarget: boolean;
  hostName: string;
  targetName: string;
  controlMode: string;
  permissions: {
    mouse: boolean;
    keyboard: boolean;
  };
  startedAt: Date;
  remainingTime: number;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  latency: number;
}

export const useRemoteControl = (socket: Socket | null) => {
  const [pendingRequest, setPendingRequest] = useState<ControlRequest | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [isControlling, setIsControlling] = useState(false);
  const [isBeingControlled, setIsBeingControlled] = useState(false);

  // Accept control request
  const acceptRequest = useCallback((sessionId: string, hostSocketId: string) => {
    socket?.emit('remote-control-response', {
      sessionId,
      hostSocketId,
      accepted: true
    });
    
    setIsBeingControlled(true);
    setActiveSession({
      sessionId,
      isHost: false,
      isTarget: true,
      hostName: pendingRequest?.hostName || 'Host',
      targetName: 'You',
      controlMode: pendingRequest?.controlMode || 'full',
      permissions: {
        mouse: pendingRequest?.permissions.mouse ?? true,
        keyboard: pendingRequest?.permissions.keyboard ?? true
      },
      startedAt: new Date(),
      remainingTime: 600,
      quality: 'good',
      latency: 0
    });
    setPendingRequest(null);
  }, [socket, pendingRequest]);

  // Deny control request
  const denyRequest = useCallback((sessionId: string, hostSocketId: string) => {
    socket?.emit('remote-control-response', {
      sessionId,
      hostSocketId,
      accepted: false
    });
    setPendingRequest(null);
  }, [socket]);

  // Stop control session
  const stopControl = useCallback(() => {
    if (activeSession) {
      socket?.emit('remote-control-stop', { sessionId: activeSession.sessionId });
      setActiveSession(null);
      setIsControlling(false);
      setIsBeingControlled(false);
    }
  }, [socket, activeSession]);

  // Update permissions
  const updatePermissions = useCallback((newPermissions: { mouse?: boolean; keyboard?: boolean }) => {
    if (activeSession) {
      const updatedPermissions = {
        ...activeSession.permissions,
        ...newPermissions
      };
      
      socket?.emit('remote-control-update-permissions', {
        sessionId: activeSession.sessionId,
        permissions: updatedPermissions
      });
      
      setActiveSession(prev => prev ? {
        ...prev,
        permissions: updatedPermissions
      } : null);
    }
  }, [socket, activeSession]);

  // Send mouse movement (when controlling)
  const sendMouseMove = useCallback((x: number, y: number) => {
    if (activeSession && isControlling) {
      socket?.emit('remote-control-mouse-move', {
        sessionId: activeSession.sessionId,
        x,
        y
      });
    }
  }, [socket, activeSession, isControlling]);

  // Send mouse click (when controlling)
  const sendMouseClick = useCallback((x: number, y: number, button: number = 0) => {
    if (activeSession && isControlling) {
      socket?.emit('remote-control-mouse-click', {
        sessionId: activeSession.sessionId,
        x,
        y,
        button
      });
    }
  }, [socket, activeSession, isControlling]);

  // Send keyboard input (when controlling)
  const sendKeyboard = useCallback((key: string, keyCode: number, modifiers: { ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean }) => {
    if (activeSession && isControlling && activeSession.permissions.keyboard) {
      socket?.emit('remote-control-keyboard', {
        sessionId: activeSession.sessionId,
        key,
        keyCode,
        ...modifiers
      });
    }
  }, [socket, activeSession, isControlling]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // Receive control request
    socket.on('remote-control-request-received', (data: ControlRequest) => {
      setPendingRequest(data);
    });

    // Control granted (when you're the host)
    socket.on('remote-control-granted', (data: { sessionId: string; targetSocketId: string; targetName: string }) => {
      setIsControlling(true);
      setActiveSession({
        sessionId: data.sessionId,
        isHost: true,
        isTarget: false,
        hostName: 'You',
        targetName: data.targetName,
        controlMode: 'full',
        permissions: { mouse: true, keyboard: true },
        startedAt: new Date(),
        remainingTime: 600,
        quality: 'good',
        latency: 0
      });
    });

    // Control denied
    socket.on('remote-control-denied', () => {
      // Show notification - handled by parent
    });

    // Control stopped
    socket.on('remote-control-stopped', () => {
      setActiveSession(null);
      setIsControlling(false);
      setIsBeingControlled(false);
    });

    // Control expired
    socket.on('remote-control-expired', () => {
      setActiveSession(null);
      setIsControlling(false);
      setIsBeingControlled(false);
    });

    // Quality update
    socket.on('remote-control-quality', (data: { latency: number; quality: string }) => {
      setActiveSession(prev => prev ? {
        ...prev,
        latency: data.latency,
        quality: data.quality as 'excellent' | 'good' | 'fair' | 'poor'
      } : null);
    });

    // Permissions updated
    socket.on('remote-control-permissions-updated', (data: { permissions: { mouse: boolean; keyboard: boolean } }) => {
      setActiveSession(prev => prev ? {
        ...prev,
        permissions: data.permissions
      } : null);
    });

    // Handle incoming control events (when being controlled)
    socket.on('remote-control-mouse-move', (data: { x: number; y: number }) => {
      // Simulate mouse movement visualization
      window.dispatchEvent(new CustomEvent('remote-mouse-move', { detail: data }));
    });

    socket.on('remote-control-mouse-click', (data: { x: number; y: number; button: number }) => {
      // Simulate click visualization
      window.dispatchEvent(new CustomEvent('remote-mouse-click', { detail: data }));
    });

    socket.on('remote-control-keyboard', (data: { key: string; keyCode: number }) => {
      // Simulate keyboard input visualization
      window.dispatchEvent(new CustomEvent('remote-keyboard', { detail: data }));
    });

    return () => {
      socket.off('remote-control-request-received');
      socket.off('remote-control-granted');
      socket.off('remote-control-denied');
      socket.off('remote-control-stopped');
      socket.off('remote-control-expired');
      socket.off('remote-control-quality');
      socket.off('remote-control-permissions-updated');
      socket.off('remote-control-mouse-move');
      socket.off('remote-control-mouse-click');
      socket.off('remote-control-keyboard');
    };
  }, [socket]);

  // Timer for remaining time
  useEffect(() => {
    if (!activeSession) return;

    const timer = setInterval(() => {
      setActiveSession(prev => {
        if (!prev) return null;
        const newRemaining = prev.remainingTime - 1;
        if (newRemaining <= 0) {
          stopControl();
          return null;
        }
        return { ...prev, remainingTime: newRemaining };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSession, stopControl]);

  return {
    pendingRequest,
    activeSession,
    isControlling,
    isBeingControlled,
    acceptRequest,
    denyRequest,
    stopControl,
    updatePermissions,
    sendMouseMove,
    sendMouseClick,
    sendKeyboard
  };
};

export default useRemoteControl;
