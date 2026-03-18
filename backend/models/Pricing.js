const mongoose = require('mongoose');

const pricingSchema = new mongoose.Schema({
  plan: {
    type: String,
    enum: ['free', 'pro', 'premium'],
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  description: String,
  
  // Pricing
  monthlyPrice: {
    type: Number,
    required: true
  },
  yearlyPrice: {
    type: Number,
    required: true
  },
  currency: {
    type: String,
    default: 'INR'
  },
  
  // Features
  features: [{
    name: String,
    included: Boolean
  }],
  
  // Limits
  limits: {
    maxMeetingDuration: Number, // in minutes, -1 for unlimited
    maxParticipants: Number,
    meetingsPerMonth: Number, // -1 for unlimited
    storageGB: Number
  },
  
  // Status
  isActive: {
    type: Boolean,
    default: true
  },
  isPopular: {
    type: Boolean,
    default: false
  },
  
  // Order
  displayOrder: {
    type: Number,
    default: 0
  },
  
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

// Seed default pricing
pricingSchema.statics.seedDefaults = async function() {
  const defaults = [
    {
      plan: 'free',
      name: 'Free',
      description: 'Perfect for individuals',
      monthlyPrice: 0,
      yearlyPrice: 0,
      features: [
        { name: '40-minute meeting limit', included: true },
        { name: 'Up to 10 participants', included: true },
        { name: 'Screen sharing', included: true },
        { name: 'Chat', included: true },
        { name: 'Recording', included: false },
        { name: 'AI Summary', included: false }
      ],
      limits: {
        maxMeetingDuration: 40,
        maxParticipants: 10,
        meetingsPerMonth: 5,
        storageGB: 0
      },
      displayOrder: 1
    },
    {
      plan: 'pro',
      name: 'Pro',
      description: 'Best for professionals',
      monthlyPrice: 199,
      yearlyPrice: 1999,
      features: [
        { name: 'Unlimited meeting duration', included: true },
        { name: 'Up to 50 participants', included: true },
        { name: 'Screen sharing', included: true },
        { name: 'Chat', included: true },
        { name: 'Recording', included: true },
        { name: 'AI Summary', included: false },
        { name: 'Analytics', included: true }
      ],
      limits: {
        maxMeetingDuration: -1,
        maxParticipants: 50,
        meetingsPerMonth: 50,
        storageGB: 10
      },
      isPopular: true,
      displayOrder: 2
    },
    {
      plan: 'premium',
      name: 'Premium',
      description: 'For enterprises and teams',
      monthlyPrice: 499,
      yearlyPrice: 4999,
      features: [
        { name: 'Unlimited meeting duration', included: true },
        { name: 'Up to 500 participants', included: true },
        { name: 'Screen sharing', included: true },
        { name: 'Chat', included: true },
        { name: 'Recording', included: true },
        { name: 'AI Summary', included: true },
        { name: 'Advanced Analytics', included: true },
        { name: 'Webinar hosting', included: true },
        { name: 'Priority support', included: true }
      ],
      limits: {
        maxMeetingDuration: -1,
        maxParticipants: 500,
        meetingsPerMonth: -1,
        storageGB: 100
      },
      displayOrder: 3
    }
  ];

  for (const pricing of defaults) {
    await this.findOneAndUpdate(
      { plan: pricing.plan },
      pricing,
      { upsert: true, new: true }
    );
  }
};

module.exports = mongoose.model('Pricing', pricingSchema);
