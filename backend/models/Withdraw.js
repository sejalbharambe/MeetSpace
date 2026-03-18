const mongoose = require('mongoose');

const withdrawSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: [100, 'Minimum withdrawal amount is ₹100']
  },
  currency: {
    type: String,
    default: 'INR'
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'processing', 'completed', 'rejected'],
    default: 'pending'
  },
  
  // Payment method
  method: {
    type: String,
    enum: ['bank', 'upi'],
    required: true
  },
  
  // Bank details
  bankDetails: {
    accountNumber: String,
    ifscCode: String,
    accountHolderName: String,
    bankName: String
  },
  
  // UPI details
  upiId: String,
  
  // Processing
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: Date,
  
  // Razorpay Payout
  razorpayPayoutId: String,
  razorpayFundAccountId: String,
  
  // Transaction
  transactionId: String,
  transactionFee: { type: Number, default: 0 },
  netAmount: Number,
  
  // Rejection
  rejectionReason: String,
  
  // Notes
  notes: String,
  
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
withdrawSchema.index({ user: 1 });
withdrawSchema.index({ status: 1 });
withdrawSchema.index({ createdAt: -1 });

// Calculate net amount before save
withdrawSchema.pre('save', function(next) {
  this.netAmount = this.amount - this.transactionFee;
  next();
});

module.exports = mongoose.model('Withdraw', withdrawSchema);
