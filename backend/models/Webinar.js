const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  email: String,
  name: String,
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  purchasedAt: { type: Date, default: Date.now },
  attended: { type: Boolean, default: false }
});

const webinarSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  description: String,
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Timing
  scheduledAt: {
    type: Date,
    required: true
  },
  duration: Number, // in minutes
  timezone: {
    type: String,
    default: 'Asia/Kolkata'
  },
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'live', 'completed', 'cancelled'],
    default: 'draft'
  },
  
  // Meeting
  meetingId: String,
  meeting: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Meeting'
  },
  
  // Pricing
  isFree: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    default: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  
  // Tickets
  maxAttendees: {
    type: Number,
    default: 100
  },
  tickets: [ticketSchema],
  
  // Revenue
  totalRevenue: {
    type: Number,
    default: 0
  },
  
  // Media
  thumbnailUrl: String,
  recordingUrl: String,
  
  // Settings
  settings: {
    allowChat: { type: Boolean, default: true },
    allowQA: { type: Boolean, default: true },
    requireRegistration: { type: Boolean, default: true },
    sendReminders: { type: Boolean, default: true }
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
webinarSchema.index({ host: 1 });
webinarSchema.index({ status: 1 });
webinarSchema.index({ scheduledAt: 1 });

// Virtual for tickets sold
webinarSchema.virtual('ticketsSold').get(function() {
  return this.tickets.length;
});

// Check if webinar has available tickets
webinarSchema.methods.hasAvailableTickets = function() {
  return this.tickets.length < this.maxAttendees;
};

module.exports = mongoose.model('Webinar', webinarSchema);
