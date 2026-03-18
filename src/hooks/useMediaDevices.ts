// Production-ready media device hook for camera and microphone
import { useState, useCallback, useRef, useEffect } from 'react';

interface MediaDeviceState {
  stream: MediaStream | null;
  videoEnabled: boolean;
  audioEnabled: boolean;
  isLoading: boolean;
  error: string | null;
  devices: {
    audioInputs: MediaDeviceInfo[];
    videoInputs: MediaDeviceInfo[];
    audioOutputs: MediaDeviceInfo[];
  };
  selectedAudioInput: string;
  selectedVideoInput: string;
}

interface UseMediaDevicesReturn extends MediaDeviceState {
  startMedia: () => Promise<boolean>;
  stopMedia: () => void;
  toggleVideo: () => void;
  toggleAudio: () => void;
  switchCamera: (deviceId: string) => Promise<void>;
  switchMicrophone: (deviceId: string) => Promise<void>;
  getScreenShare: () => Promise<MediaStream | null>;
  stopScreenShare: (stream: MediaStream) => void;
}

export function useMediaDevices(): UseMediaDevicesReturn {
  const [state, setState] = useState<MediaDeviceState>({
    stream: null,
    videoEnabled: true,
    audioEnabled: true,
    isLoading: false,
    error: null,
    devices: {
      audioInputs: [],
      videoInputs: [],
      audioOutputs: [],
    },
    selectedAudioInput: '',
    selectedVideoInput: '',
  });

  const streamRef = useRef<MediaStream | null>(null);

  // Enumerate available devices
  const enumerateDevices = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      setState(prev => ({
        ...prev,
        devices: {
          audioInputs: devices.filter(d => d.kind === 'audioinput'),
          videoInputs: devices.filter(d => d.kind === 'videoinput'),
          audioOutputs: devices.filter(d => d.kind === 'audiooutput'),
        },
      }));
    } catch (error) {
      console.error('Error enumerating devices:', error);
    }
  }, []);

  // Start media capture
  const startMedia = useCallback(async (): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Check for browser support
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support media devices. Please use Chrome, Firefox, or Edge.');
      }

      // Request permissions with optimal settings
      const constraints: MediaStreamConstraints = {
        video: {
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 30, max: 60 },
          facingMode: 'user',
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      streamRef.current = stream;
      
      // Get device IDs
      const videoTrack = stream.getVideoTracks()[0];
      const audioTrack = stream.getAudioTracks()[0];
      
      setState(prev => ({
        ...prev,
        stream,
        isLoading: false,
        videoEnabled: true,
        audioEnabled: true,
        selectedVideoInput: videoTrack?.getSettings().deviceId || '',
        selectedAudioInput: audioTrack?.getSettings().deviceId || '',
      }));

      // Enumerate devices after getting permissions
      await enumerateDevices();

      return true;
    } catch (error: any) {
      let errorMessage = 'Failed to access camera/microphone';
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = 'Camera/microphone permission denied. Please allow access in your browser settings.';
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage = 'No camera or microphone found. Please connect a device.';
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage = 'Camera/microphone is already in use by another application.';
      } else if (error.name === 'OverconstrainedError') {
        errorMessage = 'Camera settings not supported. Trying with basic settings...';
        // Try with basic constraints
        try {
          const basicStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: true,
          });
          streamRef.current = basicStream;
          setState(prev => ({
            ...prev,
            stream: basicStream,
            isLoading: false,
            videoEnabled: true,
            audioEnabled: true,
          }));
          return true;
        } catch {
          errorMessage = 'Failed to access camera with basic settings.';
        }
      }

      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));

      console.error('Media error:', error);
      return false;
    }
  }, [enumerateDevices]);

  // Stop media capture
  const stopMedia = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }
    
    setState(prev => ({
      ...prev,
      stream: null,
      videoEnabled: false,
      audioEnabled: false,
    }));
  }, []);

  // Toggle video
  const toggleVideo = useCallback(() => {
    if (streamRef.current) {
      const videoTrack = streamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setState(prev => ({
          ...prev,
          videoEnabled: videoTrack.enabled,
        }));
      }
    }
  }, []);

  // Toggle audio
  const toggleAudio = useCallback(() => {
    if (streamRef.current) {
      const audioTrack = streamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setState(prev => ({
          ...prev,
          audioEnabled: audioTrack.enabled,
        }));
      }
    }
  }, []);

  // Switch camera
  const switchCamera = useCallback(async (deviceId: string) => {
    if (!streamRef.current) return;

    try {
      // Stop current video track
      const oldVideoTrack = streamRef.current.getVideoTracks()[0];
      if (oldVideoTrack) {
        oldVideoTrack.stop();
        streamRef.current.removeTrack(oldVideoTrack);
      }

      // Get new video track
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { deviceId: { exact: deviceId } },
      });

      const newVideoTrack = newStream.getVideoTracks()[0];
      streamRef.current.addTrack(newVideoTrack);

      setState(prev => ({
        ...prev,
        selectedVideoInput: deviceId,
        stream: streamRef.current,
      }));
    } catch (error) {
      console.error('Error switching camera:', error);
    }
  }, []);

  // Switch microphone
  const switchMicrophone = useCallback(async (deviceId: string) => {
    if (!streamRef.current) return;

    try {
      // Stop current audio track
      const oldAudioTrack = streamRef.current.getAudioTracks()[0];
      if (oldAudioTrack) {
        oldAudioTrack.stop();
        streamRef.current.removeTrack(oldAudioTrack);
      }

      // Get new audio track
      const newStream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: { exact: deviceId } },
      });

      const newAudioTrack = newStream.getAudioTracks()[0];
      streamRef.current.addTrack(newAudioTrack);

      setState(prev => ({
        ...prev,
        selectedAudioInput: deviceId,
        stream: streamRef.current,
      }));
    } catch (error) {
      console.error('Error switching microphone:', error);
    }
  }, []);

  // Get screen share
  const getScreenShare = useCallback(async (): Promise<MediaStream | null> => {
    try {
      if (!navigator.mediaDevices.getDisplayMedia) {
        throw new Error('Screen sharing not supported');
      }

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      return stream;
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Screen share error:', error);
      }
      return null;
    }
  }, []);

  // Stop screen share
  const stopScreenShare = useCallback((stream: MediaStream) => {
    stream.getTracks().forEach(track => track.stop());
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Listen for device changes
  useEffect(() => {
    const handleDeviceChange = () => {
      enumerateDevices();
    };

    navigator.mediaDevices?.addEventListener('devicechange', handleDeviceChange);
    
    return () => {
      navigator.mediaDevices?.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [enumerateDevices]);

  return {
    ...state,
    startMedia,
    stopMedia,
    toggleVideo,
    toggleAudio,
    switchCamera,
    switchMicrophone,
    getScreenShare,
    stopScreenShare,
  };
}

export default useMediaDevices;
