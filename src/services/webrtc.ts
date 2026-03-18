// Production-ready WebRTC Service for MeetSpace
// Handles peer-to-peer video/audio connections

interface PeerConnection {
  pc: RTCPeerConnection;
  peerId: string;
  stream?: MediaStream;
}

interface WebRTCConfig {
  iceServers: RTCIceServer[];
}

const DEFAULT_CONFIG: WebRTCConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
  ],
};

class WebRTCService {
  private peers: Map<string, PeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private config: WebRTCConfig;
  private onRemoteStream: ((peerId: string, stream: MediaStream) => void) | null = null;
  private onPeerDisconnected: ((peerId: string) => void) | null = null;
  private onIceCandidate: ((peerId: string, candidate: RTCIceCandidate) => void) | null = null;
  private onNegotiationNeeded: ((peerId: string, offer: RTCSessionDescriptionInit) => void) | null = null;

  constructor(config: Partial<WebRTCConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  // Set callbacks
  setOnRemoteStream(callback: (peerId: string, stream: MediaStream) => void) {
    this.onRemoteStream = callback;
  }

  setOnPeerDisconnected(callback: (peerId: string) => void) {
    this.onPeerDisconnected = callback;
  }

  setOnIceCandidate(callback: (peerId: string, candidate: RTCIceCandidate) => void) {
    this.onIceCandidate = callback;
  }

  setOnNegotiationNeeded(callback: (peerId: string, offer: RTCSessionDescriptionInit) => void) {
    this.onNegotiationNeeded = callback;
  }

  // Set local stream
  setLocalStream(stream: MediaStream) {
    this.localStream = stream;
    
    // Update all existing peer connections with new stream
    this.peers.forEach((peer) => {
      const senders = peer.pc.getSenders();
      stream.getTracks().forEach(track => {
        const sender = senders.find(s => s.track?.kind === track.kind);
        if (sender) {
          sender.replaceTrack(track);
        } else {
          peer.pc.addTrack(track, stream);
        }
      });
    });
  }

  // Create peer connection
  private createPeerConnection(peerId: string): RTCPeerConnection {
    const pc = new RTCPeerConnection({
      iceServers: this.config.iceServers,
    });

    // Add local tracks
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        pc.addTrack(track, this.localStream!);
      });
    }

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && this.onIceCandidate) {
        this.onIceCandidate(peerId, event.candidate);
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || 
          pc.connectionState === 'failed' ||
          pc.connectionState === 'closed') {
        this.removePeer(peerId);
        if (this.onPeerDisconnected) {
          this.onPeerDisconnected(peerId);
        }
      }
    };

    // Handle incoming tracks
    pc.ontrack = (event) => {
      if (event.streams[0] && this.onRemoteStream) {
        this.onRemoteStream(peerId, event.streams[0]);
      }
    };

    // Handle negotiation needed
    pc.onnegotiationneeded = async () => {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        if (this.onNegotiationNeeded && pc.localDescription) {
          this.onNegotiationNeeded(peerId, pc.localDescription);
        }
      } catch (error) {
        console.error('Negotiation error:', error);
      }
    };

    this.peers.set(peerId, { pc, peerId });
    return pc;
  }

  // Create offer for a peer
  async createOffer(peerId: string): Promise<RTCSessionDescriptionInit> {
    let peer = this.peers.get(peerId);
    
    if (!peer) {
      const pc = this.createPeerConnection(peerId);
      peer = { pc, peerId };
    }

    const offer = await peer.pc.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: true,
    });

    await peer.pc.setLocalDescription(offer);
    return offer;
  }

  // Handle incoming offer
  async handleOffer(peerId: string, offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
    let peer = this.peers.get(peerId);
    
    if (!peer) {
      const pc = this.createPeerConnection(peerId);
      peer = { pc, peerId };
    }

    await peer.pc.setRemoteDescription(new RTCSessionDescription(offer));
    
    const answer = await peer.pc.createAnswer();
    await peer.pc.setLocalDescription(answer);
    
    return answer;
  }

  // Handle incoming answer
  async handleAnswer(peerId: string, answer: RTCSessionDescriptionInit): Promise<void> {
    const peer = this.peers.get(peerId);
    
    if (peer && peer.pc.signalingState !== 'stable') {
      await peer.pc.setRemoteDescription(new RTCSessionDescription(answer));
    }
  }

  // Add ICE candidate
  async addIceCandidate(peerId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const peer = this.peers.get(peerId);
    
    if (peer) {
      try {
        await peer.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error('Error adding ICE candidate:', error);
      }
    }
  }

  // Start screen sharing
  async startScreenShare(): Promise<MediaStream | null> {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      // Replace video track in all peer connections
      const videoTrack = this.screenStream.getVideoTracks()[0];
      
      this.peers.forEach((peer) => {
        const sender = peer.pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      });

      // Handle screen share end
      videoTrack.onended = () => {
        this.stopScreenShare();
      };

      return this.screenStream;
    } catch (error) {
      console.error('Screen share error:', error);
      return null;
    }
  }

  // Stop screen sharing
  stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }

    // Restore original video track
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        this.peers.forEach((peer) => {
          const sender = peer.pc.getSenders().find(s => s.track?.kind === 'video');
          if (sender) {
            sender.replaceTrack(videoTrack);
          }
        });
      }
    }
  }

  // Replace track (for switching devices)
  async replaceTrack(kind: 'audio' | 'video', track: MediaStreamTrack) {
    this.peers.forEach((peer) => {
      const sender = peer.pc.getSenders().find(s => s.track?.kind === kind);
      if (sender) {
        sender.replaceTrack(track);
      }
    });
  }

  // Remove peer
  removePeer(peerId: string) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.pc.close();
      this.peers.delete(peerId);
    }
  }

  // Get peer connection stats
  async getStats(peerId: string): Promise<RTCStatsReport | null> {
    const peer = this.peers.get(peerId);
    if (peer) {
      return peer.pc.getStats();
    }
    return null;
  }

  // Get all peers
  getPeers(): string[] {
    return Array.from(this.peers.keys());
  }

  // Get peer connection state
  getPeerState(peerId: string): RTCPeerConnectionState | null {
    const peer = this.peers.get(peerId);
    return peer ? peer.pc.connectionState : null;
  }

  // Cleanup
  cleanup() {
    this.peers.forEach((peer) => {
      peer.pc.close();
    });
    this.peers.clear();
    
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }
    
    this.localStream = null;
  }
}

// Export singleton instance
export const webrtcService = new WebRTCService();
export default WebRTCService;
