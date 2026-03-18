const Razorpay = require('razorpay');
const Withdraw = require('../models/Withdraw');
const Payment = require('../models/Payment');

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Get available balance
exports.getBalance = async (req, res) => {
  try {
    // Calculate total revenue from successful payments
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'captured' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Calculate total withdrawn
    const totalWithdrawn = await Withdraw.aggregate([
      { $match: { status: { $in: ['completed', 'processing'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Calculate total refunded
    const totalRefunded = await Payment.aggregate([
      { $match: { status: 'refunded' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const revenue = totalRevenue[0]?.total || 0;
    const withdrawn = totalWithdrawn[0]?.total || 0;
    const refunded = totalRefunded[0]?.total || 0;

    // Platform fee (Razorpay takes ~2%)
    const platformFee = revenue * 0.02;
    
    const availableBalance = revenue - withdrawn - refunded - platformFee;

    res.json({
      success: true,
      data: {
        totalRevenue: revenue,
        totalWithdrawn: withdrawn,
        totalRefunded: refunded,
        platformFee,
        availableBalance: Math.max(0, availableBalance)
      }
    });
  } catch (error) {
    console.error('Get balance error:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
};

// Get withdrawal history
exports.getWithdrawals = async (req, res) => {
  try {
    const withdrawals = await Withdraw.find()
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ success: true, data: withdrawals });
  } catch (error) {
    console.error('Get withdrawals error:', error);
    res.status(500).json({ error: 'Failed to get withdrawals' });
  }
};

// Request withdrawal
exports.requestWithdrawal = async (req, res) => {
  try {
    const { amount, method, accountDetails } = req.body;
    const userId = req.user.id;

    if (!amount || amount < 100) {
      return res.status(400).json({ error: 'Minimum withdrawal amount is ₹100' });
    }

    // Verify available balance
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'captured' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalWithdrawn = await Withdraw.aggregate([
      { $match: { status: { $in: ['completed', 'processing'] } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const revenue = totalRevenue[0]?.total || 0;
    const withdrawn = totalWithdrawn[0]?.total || 0;
    const availableBalance = revenue - withdrawn - (revenue * 0.02);

    if (amount > availableBalance) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Create withdrawal record
    const withdrawal = await Withdraw.create({
      userId,
      amount,
      method, // 'bank' or 'upi'
      accountDetails: {
        bankName: accountDetails?.bankName,
        accountNumber: accountDetails?.accountNumber,
        ifscCode: accountDetails?.ifscCode,
        accountHolderName: accountDetails?.accountHolderName,
        upiId: accountDetails?.upiId
      },
      status: 'pending',
      createdAt: new Date()
    });

    // In production, you would use Razorpay Payout API here
    // For now, we'll mark it as processing
    /*
    // Razorpay Payout API (requires Route or PaymentLinks activation)
    const payout = await razorpay.payouts.create({
      account_number: process.env.RAZORPAY_ACCOUNT_NUMBER,
      fund_account_id: fundAccountId, // Need to create fund account first
      amount: amount * 100, // In paise
      currency: 'INR',
      mode: method === 'upi' ? 'UPI' : 'IMPS',
      purpose: 'payout',
      queue_if_low_balance: true,
      reference_id: withdrawal._id.toString(),
      narration: 'MeetSpace Revenue Withdrawal'
    });
    */

    // Update status to processing
    withdrawal.status = 'processing';
    await withdrawal.save();

    res.json({
      success: true,
      message: 'Withdrawal request submitted successfully',
      data: withdrawal
    });
  } catch (error) {
    console.error('Request withdrawal error:', error);
    res.status(500).json({ error: 'Failed to process withdrawal request' });
  }
};

// Cancel withdrawal (only if pending)
exports.cancelWithdrawal = async (req, res) => {
  try {
    const { withdrawalId } = req.params;

    const withdrawal = await Withdraw.findById(withdrawalId);

    if (!withdrawal) {
      return res.status(404).json({ error: 'Withdrawal not found' });
    }

    if (withdrawal.status !== 'pending') {
      return res.status(400).json({ error: 'Can only cancel pending withdrawals' });
    }

    withdrawal.status = 'cancelled';
    await withdrawal.save();

    res.json({
      success: true,
      message: 'Withdrawal cancelled successfully',
      data: withdrawal
    });
  } catch (error) {
    console.error('Cancel withdrawal error:', error);
    res.status(500).json({ error: 'Failed to cancel withdrawal' });
  }
};
