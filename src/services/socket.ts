// Production Socket.io Service for MeetSpace
// Real-time communication for meetings

import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000';

interface SocketConfig {
  token?: string;
  reconnection?: boolean;
  reconnectionAttempts?: number;
  reconnectionDelay?: number;
}

interface JoinMeetingData {
  meetingId: string;
  userName: string;
  userId: string;
}

interface Message {
  id: string;
  odUserId: string;
  odUserName: string;
  message: string;
  timestamp: string;
}

interface Participant {
  odUserId: string;
  odName: string;
  odSocketId: string;
  joinedAt: Date;
}

type SocketCallback = (...args: any[]) => void;

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<SocketCallback>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  // Initialize socket connection
  connect(config: SocketConfig = {}): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      auth: {
        token: config.token || localStorage.getItem('meetspace_token'),
      },
      reconnection: config.reconnection ?? true,
      reconnectionAttempts: config.reconnectionAttempts ?? this.maxReconnectAttempts,
      reconnectionDelay: config.reconnectionDelay ?? 1000,
      transports: ['websocket', 'polling'],
    });

    this.setupDefaultListeners();

    return this.socket;
  }

  // Setup default connection listeners
  private setupDefaultListeners() {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;
      
      if (this.reconnectAttempts >= this.maxReconnectAttempts) {
        console.error('Max reconnection attempts reached');
      }
    });

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('Socket reconnected after', attemptNumber, 'attempts');
    });
  }

  // Get socket instance
  getSocket(): Socket | null {
    return this.socket;
  }

  // Check if connected
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  // Disconnect socket
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }

  // Join meeting room
  joinMeeting(data: JoinMeetingData) {
    this.emit('join-meeting', data);
  }

  // Leave meeting room
  leaveMeeting() {
    this.emit('leave-meeting');
  }

  // Send chat message
  sendMessage(message: string) {
    this.emit('send-message', { message });
  }

  // Send reaction
  sendReaction(emoji: string) {
    this.emit('send-reaction', { emoji });
  }

  // Send cursor position
  sendCursorMove(x: number, y: number) {
    this.emit('cursor-move', { x, y });
  }

  // WebRTC Signaling
  sendOffer(targetSocketId: string, sdp: RTCSessionDescriptionInit) {
    this.emit('offer', { target: targetSocketId, sdp });
  }

  sendAnswer(targetSocketId: string, sdp: RTCSessionDescriptionInit) {
    this.emit('answer', { target: targetSocketId, sdp });
  }

  sendIceCandidate(targetSocketId: string, candidate: RTCIceCandidate) {
    this.emit('ice-candidate', { target: targetSocketId, candidate });
  }

  // Screen sharing notifications
  notifyScreenShareStarted() {
    this.emit('screen-share-started');
  }

  notifyScreenShareStopped() {
    this.emit('screen-share-stopped');
  }

  // Mute/Video status
  notifyMuteChanged(isMuted: boolean) {
    this.emit('mute-changed', { isMuted });
  }

  notifyVideoChanged(isVideoOff: boolean) {
    this.emit('video-changed', { isVideoOff });
  }

  // Recording notifications
  notifyRecordingStarted() {
    this.emit('recording-started');
  }

  notifyRecordingStopped() {
    this.emit('recording-stopped');
  }

  // Remote Control
  requestRemoteControl(targetSocketId: string, sessionId: string, controlMode: string, permissions: any) {
    this.emit('remote-control-request', {
      targetSocketId,
      sessionId,
      controlMode,
      permissions,
    });
  }

  respondToRemoteControl(sessionId: string, hostSocketId: string, accepted: boolean) {
    this.emit('remote-control-response', {
      sessionId,
      hostSocketId,
      accepted,
    });
  }

  stopRemoteControl(sessionId: string) {
    this.emit('remote-control-stop', { sessionId });
  }

  sendRemoteMouseMove(sessionId: string, x: number, y: number) {
    this.emit('remote-control-mouse-move', { sessionId, x, y });
  }

  sendRemoteMouseClick(sessionId: string, x: number, y: number, button: number) {
    this.emit('remote-control-mouse-click', { sessionId, x, y, button });
  }

  sendRemoteKeyboard(sessionId: string, key: string, keyCode: number, modifiers: any) {
    this.emit('remote-control-keyboard', {
      sessionId,
      key,
      keyCode,
      ...modifiers,
    });
  }

  sendRemoteScroll(sessionId: string, deltaX: number, deltaY: number) {
    this.emit('remote-control-scroll', { sessionId, deltaX, deltaY });
  }

  // Generic emit
  emit(event: string, data?: any) {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    }
  }

  // Generic listener
  on(event: string, callback: SocketCallback) {
    if (!this.socket) {
      console.warn('Socket not connected. Connect before adding listeners.');
      return;
    }

    // Track listeners for cleanup
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)?.add(callback);

    this.socket.on(event, callback);
  }

  // Remove specific listener
  off(event: string, callback?: SocketCallback) {
    if (!this.socket) return;

    if (callback) {
      this.socket.off(event, callback);
      this.listeners.get(event)?.delete(callback);
    } else {
      this.socket.off(event);
      this.listeners.delete(event);
    }
  }

  // Event listeners for meeting events
  onUserJoined(callback: (data: { odUserId: string; odName: string; odSocketId: string }) => void) {
    this.on('user-joined', callback);
  }

  onUserLeft(callback: (data: { odUserId: string; odName: string }) => void) {
    this.on('user-left', callback);
  }

  onMeetingParticipants(callback: (participants: Participant[]) => void) {
    this.on('meeting-participants', callback);
  }

  onNewMessage(callback: (message: Message) => void) {
    this.on('new-message', callback);
  }

  onNewReaction(callback: (data: { odUserId: string; odUserName: string; emoji: string }) => void) {
    this.on('new-reaction', callback);
  }

  onCursorUpdate(callback: (data: { odUserId: string; odName: string; x: number; y: number }) => void) {
    this.on('cursor-update', callback);
  }

  // WebRTC signaling listeners
  onOffer(callback: (data: { sdp: RTCSessionDescriptionInit; sender: string }) => void) {
    this.on('offer', callback);
  }

  onAnswer(callback: (data: { sdp: RTCSessionDescriptionInit; sender: string }) => void) {
    this.on('answer', callback);
  }

  onIceCandidate(callback: (data: { candidate: RTCIceCandidateInit; sender: string }) => void) {
    this.on('ice-candidate', callback);
  }

  // Screen share listeners
  onUserScreenSharing(callback: (data: { odUserId: string; odUserName: string }) => void) {
    this.on('user-screen-sharing', callback);
  }

  onUserStoppedSharing(callback: (data: { odUserId: string }) => void) {
    this.on('user-stopped-sharing', callback);
  }

  // Mute/Video listeners
  onUserMuteChanged(callback: (data: { odUserId: string; isMuted: boolean }) => void) {
    this.on('user-mute-changed', callback);
  }

  onUserVideoChanged(callback: (data: { odUserId: string; isVideoOff: boolean }) => void) {
    this.on('user-video-changed', callback);
  }

  // Recording listeners
  onRecordingStarted(callback: (data: { startedBy: string }) => void) {
    this.on('meeting-recording-started', callback);
  }

  onRecordingStopped(callback: () => void) {
    this.on('meeting-recording-stopped', callback);
  }

  // Remote control listeners
  onRemoteControlRequest(callback: (data: any) => void) {
    this.on('remote-control-request-received', callback);
  }

  onRemoteControlGranted(callback: (data: any) => void) {
    this.on('remote-control-granted', callback);
  }

  onRemoteControlDenied(callback: (data: any) => void) {
    this.on('remote-control-denied', callback);
  }

  onRemoteControlStopped(callback: (data: any) => void) {
    this.on('remote-control-stopped', callback);
  }

  onRemoteControlExpired(callback: (data: any) => void) {
    this.on('remote-control-expired', callback);
  }

  onRemoteMouseMove(callback: (data: { x: number; y: number }) => void) {
    this.on('remote-control-mouse-move', callback);
  }

  onRemoteMouseClick(callback: (data: { x: number; y: number; button: number }) => void) {
    this.on('remote-control-mouse-click', callback);
  }

  onRemoteKeyboard(callback: (data: any) => void) {
    this.on('remote-control-keyboard', callback);
  }

  onRemoteScroll(callback: (data: { deltaX: number; deltaY: number }) => void) {
    this.on('remote-control-scroll', callback);
  }
}

// Export singleton instance
export const socketService = new SocketService();
export default socketService;
