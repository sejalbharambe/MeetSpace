const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'premium'],
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'expired', 'pending'],
    default: 'pending'
  },
  
  // Razorpay
  razorpaySubscriptionId: String,
  razorpayPaymentId: String,
  razorpayOrderId: String,
  
  // Dates
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: Date,
  cancelledAt: Date,
  
  // Billing
  billingCycle: {
    type: String,
    enum: ['monthly', 'yearly'],
    default: 'monthly'
  },
  autoRenew: {
    type: Boolean,
    default: true
  },
  
  // Features
  features: {
    maxMeetingDuration: Number,
    maxParticipants: Number,
    recordingEnabled: Boolean,
    aiSummaryEnabled: Boolean,
    webinarEnabled: Boolean,
    analyticsEnabled: Boolean
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
subscriptionSchema.index({ user: 1 });
subscriptionSchema.index({ status: 1 });
subscriptionSchema.index({ endDate: 1 });

// Check if subscription is active
subscriptionSchema.methods.isActive = function() {
  return this.status === 'active' && this.endDate > new Date();
};

// Get features based on plan
subscriptionSchema.statics.getPlanFeatures = function(plan) {
  const features = {
    free: {
      maxMeetingDuration: 40,
      maxParticipants: 10,
      recordingEnabled: false,
      aiSummaryEnabled: false,
      webinarEnabled: false,
      analyticsEnabled: false,
      meetingsPerMonth: 5
    },
    pro: {
      maxMeetingDuration: -1, // unlimited
      maxParticipants: 50,
      recordingEnabled: true,
      aiSummaryEnabled: false,
      webinarEnabled: true,
      analyticsEnabled: true,
      meetingsPerMonth: 50
    },
    premium: {
      maxMeetingDuration: -1,
      maxParticipants: 500,
      recordingEnabled: true,
      aiSummaryEnabled: true,
      webinarEnabled: true,
      analyticsEnabled: true,
      meetingsPerMonth: -1
    }
  };
  return features[plan] || features.free;
};

module.exports = mongoose.model('Subscription', subscriptionSchema);
