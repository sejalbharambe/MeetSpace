const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String,
  email: String,
  joinedAt: { type: Date, default: Date.now },
  leftAt: Date,
  speakingTime: { type: Number, default: 0 },
  engagementScore: { type: Number, default: 0 },
  isMuted: { type: Boolean, default: false },
  isCameraOff: { type: Boolean, default: false },
  reactions: { type: Number, default: 0 },
  messagesCount: { type: Number, default: 0 }
});

const messageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  message: String,
  timestamp: { type: Date, default: Date.now }
});

const transcriptSegmentSchema = new mongoose.Schema({
  speaker: String,
  text: String,
  timestamp: { type: Date, default: Date.now },
  duration: Number
});

const meetingSchema = new mongoose.Schema({
  meetingId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  title: {
    type: String,
    default: 'MeetSpace Meeting'
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  participants: [participantSchema],
  
  // Meeting type
  type: {
    type: String,
    enum: ['instant', 'scheduled', 'webinar', 'education', 'consultation'],
    default: 'instant'
  },
  
  // Status
  status: {
    type: String,
    enum: ['scheduled', 'ongoing', 'completed', 'cancelled'],
    default: 'scheduled'
  },
  
  // Timing
  scheduledAt: Date,
  startedAt: Date,
  endedAt: Date,
  duration: { type: Number, default: 0 },
  
  // Settings
  settings: {
    allowRecording: { type: Boolean, default: true },
    allowChat: { type: Boolean, default: true },
    allowScreenShare: { type: Boolean, default: true },
    waitingRoom: { type: Boolean, default: false },
    password: String,
    maxParticipants: { type: Number, default: 100 }
  },
  
  // Chat
  messages: [messageSchema],
  
  // Transcription & AI
  transcript: [transcriptSegmentSchema],
  aiSummary: String,
  actionPoints: [String],
  followUpTasks: [{
    task: String,
    assignee: String,
    completed: Boolean
  }],
  
  // Gamification
  leaderboard: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    speakingTime: Number,
    engagementScore: Number,
    rank: Number
  }],
  
  // Recording
  recordingUrl: String,
  recordingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recording' },
  
  // Monetization
  isPaid: { type: Boolean, default: false },
  price: { type: Number, default: 0 },
  ticketsSold: { type: Number, default: 0 },
  revenue: { type: Number, default: 0 },
  
  // Education
  isEducation: { type: Boolean, default: false },
  attendance: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: String,
    email: String,
    joinedAt: Date,
    leftAt: Date,
    attendancePercentage: Number
  }],
  quiz: {
    questions: [{
      question: String,
      options: [String],
      correctAnswer: Number
    }],
    responses: [{
      student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      answers: [Number],
      score: Number
    }]
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
meetingSchema.index({ host: 1 });
meetingSchema.index({ status: 1 });
meetingSchema.index({ startedAt: -1 });
meetingSchema.index({ type: 1 });

// Calculate meeting duration
meetingSchema.methods.calculateDuration = function() {
  if (this.startedAt && this.endedAt) {
    this.duration = Math.floor((this.endedAt - this.startedAt) / 1000 / 60);
  }
  return this.duration;
};

// Generate leaderboard
meetingSchema.methods.generateLeaderboard = function() {
  const sorted = this.participants
    .map(p => ({
      user: p.user,
      name: p.name,
      speakingTime: p.speakingTime,
      engagementScore: p.speakingTime + (p.reactions * 5) + (p.messagesCount * 2)
    }))
    .sort((a, b) => b.engagementScore - a.engagementScore);
  
  this.leaderboard = sorted.map((p, i) => ({ ...p, rank: i + 1 }));
  return this.leaderboard;
};

module.exports = mongoose.model('Meeting', meetingSchema);
