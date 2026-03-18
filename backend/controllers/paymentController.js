const Razorpay = require('razorpay');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const User = require('../models/User');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Plan prices
const PLAN_PRICES = {
  pro: 199,
  premium: 499
};

// Create order
exports.createOrder = async (req, res) => {
  try {
    const { plan } = req.body;
    
    if (!PLAN_PRICES[plan]) {
      return res.status(400).json({ error: 'Invalid plan' });
    }
    
    const amount = PLAN_PRICES[plan] * 100; // Convert to paise
    
    const options = {
      amount,
      currency: 'INR',
      receipt: `order_${Date.now()}`,
      notes: {
        userId: req.user._id.toString(),
        plan
      }
    };
    
    const order = await razorpay.orders.create(options);
    
    // Create pending payment record
    await Payment.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      amount: PLAN_PRICES[plan],
      plan,
      razorpayOrderId: order.id,
      status: 'pending'
    });
    
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Verify payment
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;
    
    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');
    
    const isValid = expectedSignature === razorpay_signature;
    
    if (!isValid) {
      // Update payment status
      await Payment.findOneAndUpdate(
        { razorpayOrderId: razorpay_order_id },
        { status: 'failed' }
      );
      return res.status(400).json({ error: 'Invalid signature' });
    }
    
    // Update payment status
    await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        status: 'success',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature
      }
    );
    
    // Create subscription
    const expiryDate = new Date();
    expiryDate.setMonth(expiryDate.getMonth() + 1);
    
    await Subscription.create({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      plan,
      price: PLAN_PRICES[plan],
      status: 'active',
      expiryDate
    });
    
    // Update user plan
    await User.findByIdAndUpdate(req.user._id, { plan });
    
    res.json({ success: true, message: 'Payment verified and subscription activated' });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get payment history
exports.getPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({ userId: req.user._id })
      .sort({ createdAt: -1 });
    
    res.json({ payments });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
};

// Razorpay Webhook Handler
exports.handleWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    
    // Verify webhook signature
    const signature = req.headers['x-razorpay-signature'];
    
    if (!signature) {
      return res.status(400).json({ error: 'No signature provided' });
    }

    const body = req.body.toString();
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');

    if (signature !== expectedSignature) {
      console.error('Webhook signature verification failed');
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const event = JSON.parse(body);
    const { event: eventType, payload } = event;

    switch (eventType) {
      case 'payment.captured':
        await handlePaymentCaptured(payload.payment.entity);
        break;
      
      case 'payment.failed':
        await handlePaymentFailed(payload.payment.entity);
        break;
      
      case 'subscription.activated':
        await handleSubscriptionActivated(payload.subscription.entity);
        break;
      
      case 'subscription.cancelled':
        await handleSubscriptionCancelled(payload.subscription.entity);
        break;
      
      default:
        console.log('Unhandled webhook event:', eventType);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// Handle payment captured
async function handlePaymentCaptured(payment) {
  try {
    const orderId = payment.order_id;
    const paymentId = payment.id;
    
    // Update payment record
    const paymentRecord = await Payment.findOneAndUpdate(
      { razorpayOrderId: orderId },
      {
        status: 'success',
        razorpayPaymentId: paymentId,
        capturedAt: new Date()
      },
      { new: true }
    );

    if (paymentRecord) {
      // Create or update subscription
      const expiryDate = new Date();
      expiryDate.setMonth(expiryDate.getMonth() + 1);

      await Subscription.findOneAndUpdate(
        { userId: paymentRecord.userId },
        {
          plan: paymentRecord.plan,
          price: paymentRecord.amount,
          status: 'active',
          expiryDate,
          lastPaymentId: paymentId
        },
        { upsert: true, new: true }
      );

      // Update user plan
      await User.findByIdAndUpdate(paymentRecord.userId, {
        plan: paymentRecord.plan
      });

      console.log('Payment captured and subscription activated:', paymentId);
    }
  } catch (error) {
    console.error('Error handling payment captured:', error);
  }
}

// Handle payment failed
async function handlePaymentFailed(payment) {
  try {
    const orderId = payment.order_id;
    
    await Payment.findOneAndUpdate(
      { razorpayOrderId: orderId },
      {
        status: 'failed',
        failureReason: payment.error_description || 'Payment failed'
      }
    );

    console.log('Payment failed:', orderId);
  } catch (error) {
    console.error('Error handling payment failed:', error);
  }
}

// Handle subscription activated
async function handleSubscriptionActivated(subscription) {
  try {
    const userId = subscription.notes?.userId;
    const plan = subscription.notes?.plan;

    if (userId && plan) {
      const expiryDate = new Date(subscription.current_end * 1000);

      await Subscription.findOneAndUpdate(
        { razorpaySubscriptionId: subscription.id },
        {
          userId,
          plan,
          status: 'active',
          expiryDate,
          razorpaySubscriptionId: subscription.id
        },
        { upsert: true }
      );

      await User.findByIdAndUpdate(userId, { plan });

      console.log('Subscription activated:', subscription.id);
    }
  } catch (error) {
    console.error('Error handling subscription activated:', error);
  }
}

// Handle subscription cancelled
async function handleSubscriptionCancelled(subscription) {
  try {
    await Subscription.findOneAndUpdate(
      { razorpaySubscriptionId: subscription.id },
      {
        status: 'cancelled',
        cancelledAt: new Date()
      }
    );

    // Downgrade user to free plan
    const sub = await Subscription.findOne({ razorpaySubscriptionId: subscription.id });
    if (sub) {
      await User.findByIdAndUpdate(sub.userId, { plan: 'free' });
    }

    console.log('Subscription cancelled:', subscription.id);
  } catch (error) {
    console.error('Error handling subscription cancelled:', error);
  }
}
