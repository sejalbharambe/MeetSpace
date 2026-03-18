const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const badgeSchema = new mongoose.Schema({
  name: String,
  icon: String,
  earnedAt: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  avatar: {
    type: String,
    default: null
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'super-admin'],
    default: 'user'
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'premium'],
    default: 'free'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'blocked', 'suspended'],
    default: 'active'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  
  // Subscription info
  subscriptionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription'
  },
  subscriptionExpiresAt: Date,
  
  // Gamification
  totalMeetings: { type: Number, default: 0 },
  totalSpeakingTime: { type: Number, default: 0 },
  engagementScore: { type: Number, default: 0 },
  points: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  badges: [badgeSchema],
  
  // Analytics
  lastLoginAt: Date,
  loginCount: { type: Number, default: 0 },
  meetingsHosted: { type: Number, default: 0 },
  meetingsJoined: { type: Number, default: 0 },
  
  // Education mode
  isStudent: { type: Boolean, default: false },
  isTeacher: { type: Boolean, default: false },
  parentEmail: String,
  institution: String,
  
  // Monetization
  earnings: { type: Number, default: 0 },
  withdrawableBalance: { type: Number, default: 0 },
  
  // Security
  passwordChangedAt: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ plan: 1 });
userSchema.index({ status: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  this.passwordChangedAt = new Date();
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Check if password changed after JWT issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Update engagement score
userSchema.methods.updateEngagementScore = function() {
  const meetingScore = this.totalMeetings * 10;
  const speakingScore = Math.floor(this.totalSpeakingTime / 60) * 5;
  const badgeScore = this.badges.length * 20;
  this.engagementScore = meetingScore + speakingScore + badgeScore;
  this.points = this.engagementScore;
  this.level = Math.floor(this.points / 100) + 1;
};

module.exports = mongoose.model('User', userSchema);
