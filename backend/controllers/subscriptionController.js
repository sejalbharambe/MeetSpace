const Subscription = require('../models/Subscription');
const Pricing = require('../models/Pricing');
const User = require('../models/User');

// Get my subscription
exports.getMySubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      userId: req.user._id,
      status: 'active'
    });
    
    res.json({ subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Subscribe to a plan
exports.subscribe = async (req, res) => {
  try {
    const { plan, paymentId, orderId } = req.body;
    
    // Cancel existing subscription
    await Subscription.updateMany(
      { userId: req.user._id, status: 'active' },
      { status: 'cancelled' }
    );
    
    // Create new subscription
    const subscription = await Subscription.create({
      userId: req.user._id,
      plan,
      status: 'active',
      startDate: new Date(),
      expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      paymentId,
      orderId
    });
    
    // Update user plan
    await User.findByIdAndUpdate(req.user._id, { plan });
    
    res.status(201).json({ subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Upgrade subscription
exports.upgradeSubscription = async (req, res) => {
  try {
    const { plan, paymentId, orderId } = req.body;
    
    // Update existing subscription
    const subscription = await Subscription.findOneAndUpdate(
      { userId: req.user._id, status: 'active' },
      { 
        plan,
        paymentId,
        orderId,
        startDate: new Date(),
        expiryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      },
      { new: true, upsert: true }
    );
    
    // Update user plan
    await User.findByIdAndUpdate(req.user._id, { plan });
    
    res.json({ subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get subscription history
exports.getSubscriptionHistory = async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ userId: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json({ subscriptions });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get current subscription (alias)
exports.getCurrentSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      userId: req.user._id,
      status: 'active'
    });
    
    res.json({ subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Get available plans
exports.getPlans = async (req, res) => {
  try {
    let plans = await Pricing.find({ isActive: true });
    
    // If no plans in DB, return default
    if (plans.length === 0) {
      plans = [
        {
          plan: 'free',
          name: 'Free',
          price: 0,
          currency: 'INR',
          features: [
            '40 minute meeting limit',
            'Up to 5 meetings per month',
            'Basic video quality',
            'Screen sharing'
          ],
          limits: {
            meetingDuration: 40,
            meetingsPerMonth: 5,
            recording: false,
            aiSummary: false,
            screenShare: true
          }
        },
        {
          plan: 'pro',
          name: 'Pro',
          price: 199,
          currency: 'INR',
          features: [
            'Unlimited meeting duration',
            'Up to 50 meetings per month',
            'HD video quality',
            'Screen sharing',
            'Meeting recording',
            'Priority support'
          ],
          limits: {
            meetingDuration: -1,
            meetingsPerMonth: 50,
            recording: true,
            aiSummary: false,
            screenShare: true
          }
        },
        {
          plan: 'premium',
          name: 'Premium',
          price: 499,
          currency: 'INR',
          features: [
            'Unlimited meeting duration',
            'Unlimited meetings',
            '4K video quality',
            'Screen sharing',
            'Meeting recording',
            'AI meeting summary',
            'Custom branding',
            '24/7 Priority support'
          ],
          limits: {
            meetingDuration: -1,
            meetingsPerMonth: -1,
            recording: true,
            aiSummary: true,
            screenShare: true
          }
        }
      ];
    }
    
    res.json({ plans });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Cancel subscription
exports.cancelSubscription = async (req, res) => {
  try {
    const subscription = await Subscription.findOneAndUpdate(
      { userId: req.user._id, status: 'active' },
      { status: 'cancelled', autoRenew: false },
      { new: true }
    );
    
    if (!subscription) {
      return res.status(404).json({ error: 'No active subscription found' });
    }
    
    // Update user plan to free
    await User.findByIdAndUpdate(req.user._id, { plan: 'free' });
    
    res.json({ message: 'Subscription cancelled', subscription });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};
