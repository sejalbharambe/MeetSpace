const jwt = require('jsonwebtoken');

// Store active meetings and participants
const meetings = new Map();
const userSockets = new Map();
const activeControlSessions = new Map();

module.exports = (io) => {
  // Authentication middleware for socket
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      socket.user = { id: socket.id, name: 'Guest' };
      return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = {
        id: decoded.userId,
        name: decoded.name || 'User',
        role: decoded.role
      };
      next();
    } catch (error) {
      socket.user = { id: socket.id, name: 'Guest' };
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join meeting
    socket.on('join-meeting', (data) => {
      const { meetingId, userName, odUserId } = data;
      
      socket.join(meetingId);
      socket.meetingId = meetingId;
      socket.userName = userName || socket.user?.name || 'Guest';
      socket.odUserId = odUserId || socket.user?.id;

      // Add to meeting participants
      if (!meetings.has(meetingId)) {
        meetings.set(meetingId, new Map());
      }
      
      const meetingParticipants = meetings.get(meetingId);
      meetingParticipants.set(socket.id, {
        odUserId: socket.odUserId,
        name: socket.userName,
        socketId: socket.id,
        joinedAt: new Date()
      });

      // Store user socket
      userSockets.set(socket.odUserId, socket.id);

      // Notify others
      socket.to(meetingId).emit('user-joined', {
        odUserId: socket.odUserId,
        name: socket.userName,
        socketId: socket.id
      });

      // Send current participants to the new user
      const participants = Array.from(meetingParticipants.values());
      socket.emit('meeting-participants', participants);

      console.log(`${socket.userName} joined meeting ${meetingId}`);
    });

    // Leave meeting
    socket.on('leave-meeting', () => {
      handleLeave(socket, io);
    });

    // Cursor movement
    socket.on('cursor-move', (data) => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('cursor-update', {
          odUserId: socket.odUserId || socket.id,
          name: socket.userName,
          x: data.x,
          y: data.y
        });
      }
    });

    // Chat message
    socket.on('send-message', (data) => {
      if (socket.meetingId) {
        const message = {
          id: Date.now().toString(),
          odUserId: socket.odUserId || socket.id,
          userName: socket.userName || 'Guest',
          message: data.message,
          timestamp: new Date().toISOString()
        };

        io.to(socket.meetingId).emit('new-message', message);
      }
    });

    // Reaction
    socket.on('send-reaction', (data) => {
      if (socket.meetingId) {
        io.to(socket.meetingId).emit('new-reaction', {
          odUserId: socket.odUserId || socket.id,
          userName: socket.userName,
          emoji: data.emoji
        });
      }
    });

    // Speaking status
    socket.on('speaking-started', () => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('user-speaking', {
          odUserId: socket.odUserId || socket.id
        });
      }
    });

    socket.on('speaking-stopped', () => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('user-stopped-speaking', {
          odUserId: socket.odUserId || socket.id
        });
      }
    });

    // WebRTC signaling
    socket.on('offer', (data) => {
      socket.to(data.target).emit('offer', {
        sdp: data.sdp,
        sender: socket.id
      });
    });

    socket.on('answer', (data) => {
      socket.to(data.target).emit('answer', {
        sdp: data.sdp,
        sender: socket.id
      });
    });

    socket.on('ice-candidate', (data) => {
      socket.to(data.target).emit('ice-candidate', {
        candidate: data.candidate,
        sender: socket.id
      });
    });

    // Screen share
    socket.on('screen-share-started', () => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('user-screen-sharing', {
          odUserId: socket.odUserId || socket.id,
          userName: socket.userName
        });
      }
    });

    socket.on('screen-share-stopped', () => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('user-stopped-sharing', {
          odUserId: socket.odUserId || socket.id
        });
      }
    });

    // Mute/unmute
    socket.on('mute-changed', (data) => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('user-mute-changed', {
          odUserId: socket.odUserId || socket.id,
          isMuted: data.isMuted
        });
      }
    });

    // Video toggle
    socket.on('video-changed', (data) => {
      if (socket.meetingId) {
        socket.to(socket.meetingId).emit('user-video-changed', {
          odUserId: socket.odUserId || socket.id,
          isVideoOff: data.isVideoOff
        });
      }
    });

    // Recording
    socket.on('recording-started', () => {
      if (socket.meetingId) {
        io.to(socket.meetingId).emit('meeting-recording-started', {
          startedBy: socket.userName
        });
      }
    });

    socket.on('recording-stopped', () => {
      if (socket.meetingId) {
        io.to(socket.meetingId).emit('meeting-recording-stopped');
      }
    });

    // ==========================================
    // REMOTE CONTROL EVENTS
    // ==========================================

    // Host requests control of participant's device
    socket.on('remote-control-request', async (data) => {
      const { targetSocketId, sessionId, controlMode, permissions } = data;
      
      // Send request to target participant
      io.to(targetSocketId).emit('remote-control-request-received', {
        sessionId,
        hostSocketId: socket.id,
        hostName: socket.userName,
        controlMode,
        permissions
      });

      console.log(`Remote control request: ${socket.userName} -> ${targetSocketId}`);
    });

    // Participant responds to control request
    socket.on('remote-control-response', async (data) => {
      const { sessionId, hostSocketId, accepted } = data;

      if (accepted) {
        // Store active control session
        activeControlSessions.set(sessionId, {
          hostSocketId,
          targetSocketId: socket.id,
          meetingId: socket.meetingId,
          startedAt: new Date()
        });

        // Notify host that control is granted
        io.to(hostSocketId).emit('remote-control-granted', {
          sessionId,
          targetSocketId: socket.id,
          targetName: socket.userName
        });

        // Notify the whole meeting
        io.to(socket.meetingId).emit('remote-control-started', {
          sessionId,
          hostName: io.sockets.sockets.get(hostSocketId)?.userName || 'Host',
          targetName: socket.userName
        });
      } else {
        // Notify host that control was denied
        io.to(hostSocketId).emit('remote-control-denied', {
          sessionId,
          targetName: socket.userName
        });
      }

      console.log(`Remote control ${accepted ? 'accepted' : 'denied'}: ${socket.userName}`);
    });

    // Stop remote control
    socket.on('remote-control-stop', async (data) => {
      const { sessionId } = data;
      
      const session = activeControlSessions.get(sessionId);
      if (session) {
        // Notify both parties
        io.to(session.hostSocketId).emit('remote-control-stopped', {
          sessionId,
          stoppedBy: socket.userName
        });
        io.to(session.targetSocketId).emit('remote-control-stopped', {
          sessionId,
          stoppedBy: socket.userName
        });

        // Notify meeting
        io.to(session.meetingId).emit('remote-control-ended', {
          sessionId
        });

        activeControlSessions.delete(sessionId);
      }

      console.log(`Remote control stopped: ${sessionId}`);
    });

    // Remote control events - mouse movement
    socket.on('remote-control-mouse-move', (data) => {
      const { sessionId, x, y } = data;
      const session = activeControlSessions.get(sessionId);
      
      if (session && session.hostSocketId === socket.id) {
        io.to(session.targetSocketId).emit('remote-control-mouse-move', { x, y });
      }
    });

    // Remote control events - mouse click
    socket.on('remote-control-mouse-click', (data) => {
      const { sessionId, x, y, button } = data;
      const session = activeControlSessions.get(sessionId);
      
      if (session && session.hostSocketId === socket.id) {
        io.to(session.targetSocketId).emit('remote-control-mouse-click', { x, y, button });
      }
    });

    // Remote control events - keyboard input
    socket.on('remote-control-keyboard', (data) => {
      const { sessionId, key, keyCode, ctrlKey, shiftKey, altKey } = data;
      const session = activeControlSessions.get(sessionId);
      
      if (session && session.hostSocketId === socket.id) {
        io.to(session.targetSocketId).emit('remote-control-keyboard', { 
          key, keyCode, ctrlKey, shiftKey, altKey 
        });
      }
    });

    // Remote control events - scroll
    socket.on('remote-control-scroll', (data) => {
      const { sessionId, deltaX, deltaY } = data;
      const session = activeControlSessions.get(sessionId);
      
      if (session && session.hostSocketId === socket.id) {
        io.to(session.targetSocketId).emit('remote-control-scroll', { deltaX, deltaY });
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      // Clean up any active control sessions
      for (const [sessionId, session] of activeControlSessions.entries()) {
        if (session.hostSocketId === socket.id || session.targetSocketId === socket.id) {
          const otherSocketId = session.hostSocketId === socket.id 
            ? session.targetSocketId 
            : session.hostSocketId;
          
          io.to(otherSocketId).emit('remote-control-stopped', {
            sessionId,
            stoppedBy: 'disconnect'
          });
          
          activeControlSessions.delete(sessionId);
        }
      }

      handleLeave(socket, io);
      console.log(`User disconnected: ${socket.id}`);
    });
  });

  // Cleanup expired control sessions periodically
  setInterval(() => {
    const maxDuration = 10 * 60 * 1000; // 10 minutes
    const now = Date.now();

    for (const [sessionId, session] of activeControlSessions.entries()) {
      if (now - session.startedAt.getTime() > maxDuration) {
        io.to(session.hostSocketId).emit('remote-control-expired', { sessionId });
        io.to(session.targetSocketId).emit('remote-control-expired', { sessionId });
        activeControlSessions.delete(sessionId);
        console.log(`Remote control session expired: ${sessionId}`);
      }
    }
  }, 30000); // Check every 30 seconds
};

function handleLeave(socket, io) {
  if (socket.meetingId) {
    const meetingId = socket.meetingId;
    
    // Remove from meeting participants
    if (meetings.has(meetingId)) {
      const meetingParticipants = meetings.get(meetingId);
      meetingParticipants.delete(socket.id);

      // If no participants left, remove the meeting
      if (meetingParticipants.size === 0) {
        meetings.delete(meetingId);
      }
    }

    // Remove from user sockets
    userSockets.delete(socket.odUserId);

    // Notify others
    socket.to(meetingId).emit('user-left', {
      odUserId: socket.odUserId || socket.id,
      name: socket.userName
    });

    socket.leave(meetingId);
    socket.meetingId = null;
  }
}
