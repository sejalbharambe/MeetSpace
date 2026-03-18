const User = require('../models/User');
const Meeting = require('../models/Meeting');
const Recording = require('../models/Recording');
const Subscription = require('../models/Subscription');
const Payment = require('../models/Payment');
const Withdraw = require('../models/Withdraw');
const Pricing = require('../models/Pricing');
const bcrypt = require('bcryptjs');

// Get dashboard stats
exports.getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalMeetings = await Meeting.countDocuments();
    const activeMeetings = await Meeting.countDocuments({ status: 'ongoing' });
    const totalSubscriptions = await Subscription.countDocuments({ status: 'active' });
    
    const payments = await Payment.find({ status: 'success' });
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    
    res.json({
      totalUsers,
      totalMeetings,
      activeMeetings,
      totalSubscriptions,
      totalRevenue
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get dashboard (alias for getStats with more data)
exports.getDashboard = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalMeetings = await Meeting.countDocuments();
    const activeMeetings = await Meeting.countDocuments({ status: 'ongoing' });
    const totalSubscriptions = await Subscription.countDocuments({ status: 'active' });
    
    const payments = await Payment.find({ status: 'success' });
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select('-password');
    const recentMeetings = await Meeting.find().sort({ createdAt: -1 }).limit(5);
    
    res.json({
      stats: {
        totalUsers,
        totalMeetings,
        activeMeetings,
        totalSubscriptions,
        totalRevenue
      },
      recentUsers,
      recentMeetings
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Grant premium to user
exports.grantPremium = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { plan: 'premium' },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Create subscription record
    await Subscription.create({
      userId: user._id,
      plan: 'premium',
      status: 'active',
      startDate: new Date(),
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      grantedBy: req.user._id
    });
    
    res.json({ user, message: 'Premium granted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get recent activity
exports.getRecentActivity = async (req, res) => {
  try {
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5);
    const recentMeetings = await Meeting.find().sort({ createdAt: -1 }).limit(5);
    const recentPayments = await Payment.find({ status: 'success' }).sort({ createdAt: -1 }).limit(5);
    
    res.json({ recentUsers, recentMeetings, recentPayments });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all users
exports.getUsers = async (req, res) => {
  try {
    const { search, plan, status, page = 1, limit = 20 } = req.query;
    
    const query = { role: { $ne: 'super-admin' } };
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (plan) query.plan = plan;
    if (status) query.status = status;
    
    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    res.json({ users, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get single user
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update user
exports.updateUser = async (req, res) => {
  try {
    const { name, email, plan, status } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, plan, status },
      { new: true }
    );
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Block user
exports.blockUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: 'blocked' },
      { new: true }
    );
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Unblock user
exports.unblockUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { status: 'active' },
      { new: true }
    );
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete user
exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await Meeting.deleteMany({ hostId: req.params.id });
    await Recording.deleteMany({ userId: req.params.id });
    await Subscription.deleteMany({ userId: req.params.id });
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Change user plan
exports.changeUserPlan = async (req, res) => {
  try {
    const { plan } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { plan },
      { new: true }
    );
    res.json({ user });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all meetings
exports.getMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find()
      .sort({ createdAt: -1 })
      .populate('hostId', 'name email');
    res.json({ meetings });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Force end meeting
exports.forceEndMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findByIdAndUpdate(
      req.params.id,
      { status: 'completed', endTime: new Date() },
      { new: true }
    );
    res.json({ meeting });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete meeting
exports.deleteMeeting = async (req, res) => {
  try {
    await Meeting.findByIdAndDelete(req.params.id);
    res.json({ message: 'Meeting deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all recordings
exports.getRecordings = async (req, res) => {
  try {
    const recordings = await Recording.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email');
    res.json({ recordings });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete recording
exports.deleteRecording = async (req, res) => {
  try {
    await Recording.findByIdAndDelete(req.params.id);
    res.json({ message: 'Recording deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all subscriptions
exports.getSubscriptions = async (req, res) => {
  try {
    const subscriptions = await Subscription.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email');
    res.json({ subscriptions });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update subscription
exports.updateSubscription = async (req, res) => {
  try {
    const { plan, status, expiryDate } = req.body;
    const subscription = await Subscription.findByIdAndUpdate(
      req.params.id,
      { plan, status, expiryDate },
      { new: true }
    );
    res.json({ subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Cancel subscription
exports.cancelSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled' },
      { new: true }
    );
    await User.findByIdAndUpdate(subscription.userId, { plan: 'free' });
    res.json({ subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all payments
exports.getPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .sort({ createdAt: -1 })
      .populate('userId', 'name email');
    res.json({ payments });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Refund payment
exports.refundPayment = async (req, res) => {
  try {
    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      { status: 'refunded', refundedAt: new Date() },
      { new: true }
    );
    res.json({ payment });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get analytics
exports.getAnalytics = async (req, res) => {
  try {
    const { range = '7d' } = req.query;
    
    let days = 7;
    if (range === '30d') days = 30;
    if (range === '90d') days = 90;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const users = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    const payments = await Payment.aggregate([
      { $match: { createdAt: { $gte: startDate }, status: 'success' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, amount: { $sum: '$amount' } } },
      { $sort: { _id: 1 } }
    ]);
    
    const subscriptions = await Subscription.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    res.json({ users, payments, subscriptions });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get admins
exports.getAdmins = async (req, res) => {
  try {
    const admins = await User.find({ role: { $in: ['admin', 'super-admin'] } });
    res.json({ admins });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Create admin
exports.createAdmin = async (req, res) => {
  try {
    const { name, email, password, role = 'admin' } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ error: 'Email already exists' });
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
      plan: 'premium',
      status: 'active'
    });
    
    res.status(201).json({ admin });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete admin
exports.deleteAdmin = async (req, res) => {
  try {
    const admin = await User.findById(req.params.id);
    if (admin.role === 'super-admin') {
      return res.status(403).json({ error: 'Cannot delete super admin' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Admin deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Change admin role
exports.changeAdminRole = async (req, res) => {
  try {
    const { role } = req.body;
    const admin = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    );
    res.json({ admin });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get withdrawals
exports.getWithdrawals = async (req, res) => {
  try {
    const withdrawals = await Withdraw.find().sort({ createdAt: -1 });
    res.json({ withdrawals });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Create withdrawal
exports.createWithdrawal = async (req, res) => {
  try {
    const { amount, method, bankDetails, upiId } = req.body;
    
    const withdrawal = await Withdraw.create({
      adminId: req.user._id,
      amount,
      method,
      bankDetails,
      upiId,
      status: 'pending'
    });
    
    res.status(201).json({ withdrawal });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get balance
exports.getBalance = async (req, res) => {
  try {
    const payments = await Payment.find({ status: 'success' });
    const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    
    const withdrawals = await Withdraw.find({ status: 'completed' });
    const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);
    
    const pendingWithdrawals = await Withdraw.find({ status: 'pending' });
    const pendingAmount = pendingWithdrawals.reduce((sum, w) => sum + w.amount, 0);
    
    res.json({
      totalRevenue,
      totalWithdrawn,
      pendingAmount,
      availableBalance: totalRevenue - totalWithdrawn - pendingAmount
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get pricing
exports.getPricing = async (req, res) => {
  try {
    let pricing = await Pricing.find();
    
    if (pricing.length === 0) {
      // Create default pricing
      pricing = await Pricing.insertMany([
        {
          plan: 'free',
          name: 'Free',
          price: 0,
          features: ['40 min meetings', '5 meetings/month', 'Basic quality'],
          limits: { meetingDuration: 40, meetingsPerMonth: 5, recording: false, aiSummary: false }
        },
        {
          plan: 'pro',
          name: 'Pro',
          price: 199,
          features: ['Unlimited duration', '50 meetings/month', 'HD quality', 'Recording'],
          limits: { meetingDuration: -1, meetingsPerMonth: 50, recording: true, aiSummary: false }
        },
        {
          plan: 'premium',
          name: 'Premium',
          price: 499,
          features: ['Unlimited everything', '4K quality', 'Recording', 'AI Summary'],
          limits: { meetingDuration: -1, meetingsPerMonth: -1, recording: true, aiSummary: true }
        }
      ]);
    }
    
    res.json({ pricing });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update pricing
exports.updatePricing = async (req, res) => {
  try {
    const { plans } = req.body;
    
    for (const plan of plans) {
      await Pricing.findOneAndUpdate(
        { plan: plan.plan },
        plan,
        { upsert: true }
      );
    }
    
    const pricing = await Pricing.find();
    res.json({ pricing });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get settings
exports.getSettings = async (req, res) => {
  try {
    // Return default settings (could be stored in DB)
    res.json({
      settings: {
        platformName: 'MeetSpace',
        tagline: 'Video meetings that feel real',
        supportEmail: 'support@meetspace.com',
        maxMeetingParticipants: 100
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Update settings
exports.updateSettings = async (req, res) => {
  try {
    // In production, save to DB
    res.json({ settings: req.body });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};
