const jwt = require('jsonwebtoken');
const User = require('../models/User');

const rooms = new Map(); // meetingId -> Set of socket ids
const userSockets = new Map(); // odayId -> socketId
const socketUsers = new Map(); // socketId -> { odayId, odayName, meetingId }

module.exports = (io) => {
  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      socket.userName = user.name;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userName} (${socket.id})`);
    userSockets.set(socket.userId, socket.id);

    // Join meeting
    socket.on('join-meeting', ({ meetingId, userName }) => {
      socket.join(meetingId);
      
      if (!rooms.has(meetingId)) {
        rooms.set(meetingId, new Set());
      }
      rooms.get(meetingId).add(socket.id);
      
      socketUsers.set(socket.id, {
        odayId: socket.userId,
        odayName: userName || socket.userName,
        meetingId
      });

      // Notify others
      socket.to(meetingId).emit('participant-joined', {
        id: socket.userId,
        name: userName || socket.userName,
        isMuted: false,
        isVideoOff: false,
        isHost: false
      });

      // Send current participants to the new user
      const participants = [];
      const roomSockets = rooms.get(meetingId);
      if (roomSockets) {
        roomSockets.forEach(socketId => {
          const userData = socketUsers.get(socketId);
          if (userData && socketId !== socket.id) {
            participants.push({
              id: userData.odayId,
              name: userData.odayName,
              isMuted: false,
              isVideoOff: false,
              isHost: false
            });
          }
        });
      }
      socket.emit('current-participants', participants);

      console.log(`${userName || socket.userName} joined meeting ${meetingId}`);
    });

    // Leave meeting
    socket.on('leave-meeting', ({ meetingId }) => {
      socket.leave(meetingId);
      
      const room = rooms.get(meetingId);
      if (room) {
        room.delete(socket.id);
        if (room.size === 0) {
          rooms.delete(meetingId);
        }
      }
      
      socket.to(meetingId).emit('participant-left', socket.userId);
      socketUsers.delete(socket.id);
      
      console.log(`${socket.userName} left meeting ${meetingId}`);
    });

    // Cursor move
    socket.on('cursor-move', ({ meetingId, x, y, userName }) => {
      socket.to(meetingId).emit('cursor-update', {
        odayId: socket.userId,
        odayName: userName || socket.userName,
        x,
        y
      });
    });

    // Send message
    socket.on('send-message', ({ meetingId, message, userName }) => {
      const msgData = {
        id: Date.now().toString(),
        odayId: socket.userId,
        odayName: userName || socket.userName,
        message,
        timestamp: new Date()
      };
      
      socket.to(meetingId).emit('receive-message', msgData);
      console.log(`Message in ${meetingId}: ${message}`);
    });

    // Send reaction
    socket.on('send-reaction', ({ meetingId, emoji, userName }) => {
      const reactionData = {
        id: Date.now().toString(),
        odayId: socket.userId,
        odayName: userName || socket.userName,
        emoji,
        timestamp: Date.now()
      };
      
      socket.to(meetingId).emit('receive-reaction', reactionData);
      console.log(`Reaction in ${meetingId}: ${emoji}`);
    });

    // Update media state
    socket.on('media-state-update', ({ meetingId, odayId, isMuted, isVideoOff }) => {
      socket.to(meetingId).emit('participant-media-update', {
        odayId,
        isMuted,
        isVideoOff
      });
    });

    // WebRTC signaling
    socket.on('offer', ({ meetingId, offer, to }) => {
      io.to(to).emit('offer', {
        offer,
        from: socket.id
      });
    });

    socket.on('answer', ({ meetingId, answer, to }) => {
      io.to(to).emit('answer', {
        answer,
        from: socket.id
      });
    });

    socket.on('ice-candidate', ({ meetingId, candidate, to }) => {
      io.to(to).emit('ice-candidate', {
        candidate,
        from: socket.id
      });
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userName} (${socket.id})`);
      
      const userData = socketUsers.get(socket.id);
      if (userData) {
        const { meetingId } = userData;
        const room = rooms.get(meetingId);
        if (room) {
          room.delete(socket.id);
          if (room.size === 0) {
            rooms.delete(meetingId);
          }
        }
        socket.to(meetingId).emit('participant-left', socket.userId);
      }
      
      userSockets.delete(socket.userId);
      socketUsers.delete(socket.id);
    });
  });
};
