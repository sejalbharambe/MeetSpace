const mongoose = require('mongoose');

const recordingSchema = new mongoose.Schema({
  meeting: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meeting',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  
  // File info
  fileUrl: String,
  fileName: String,
  fileSize: Number,
  duration: Number,
  format: {
    type: String,
    default: 'webm'
  },
  
  // Thumbnail
  thumbnailUrl: String,
  
  // Transcription
  transcript: String,
  aiSummary: String,
  
  // Status
  status: {
    type: String,
    enum: ['processing', 'ready', 'failed', 'deleted'],
    default: 'processing'
  },
  
  // Access
  isPublic: {
    type: Boolean,
    default: false
  },
  shareableLink: String,
  
  // Storage
  storageProvider: {
    type: String,
    enum: ['local', 's3', 'cloudinary'],
    default: 'local'
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
recordingSchema.index({ user: 1 });
recordingSchema.index({ meeting: 1 });
recordingSchema.index({ status: 1 });

module.exports = mongoose.model('Recording', recordingSchema);
