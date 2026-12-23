import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { createStripeCheckoutSession } from '../services/stripe.service.js';
import {
  createRazorpayOrder,
  verifyPaymentSignature,
  getPaymentDetails,
  capturePayment,
  refundPayment,
} from '../services/razorpay.service.js';
import PDFDocument from 'pdfkit';

// @desc    Create Payment Order (Mock / Stripe-ready structure)
// @route   POST /api/payments/create-order
// @access  Private
export const createOrder = async (req, res) => {
  return res.status(410).json({ success: false, message: 'Mock payment orders are disabled. Use Razorpay checkout.' });
};

// @desc    Verify Payment & Upgrade Plan
// @route   POST /api/payments/verify
// @access  Private
export const verifyPayment = async (req, res) => {
  return res.status(410).json({ success: false, message: 'Client-reported mock payment verification is disabled. Use Razorpay checkout.' });
};

export const downgradeToFreePlan = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  user.subscriptionPlan = 'free';
  user.tokenLimit = 5000;
  user.planRenewalAt = null;
  await user.save();
  return res.status(200).json({
    success: true,
    message: 'Plan changed to Free.',
    data: { subscriptionPlan: user.subscriptionPlan, tokenLimit: user.tokenLimit },
  });
};

// @desc Create Stripe Checkout Session
// @route POST /api/payments/checkout
// @access Private
export const createCheckout = async (req, res) => {
  try {
    const { plan, amount } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const session = await createStripeCheckoutSession({ userId: user._id, email: user.email, plan, amount });
    res.status(200).json({ success: true, url: session.url, id: session.id });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Checkout creation failed', error: error.message });
  }
};

// @desc    Create Razorpay Order for Plan Upgrade
// @route   POST /api/payments/razorpay/create-order
// @access  Private
export const createRazorpayOrderController = async (req, res) => {
  try {
    const { plan, amount, paymentMethod } = req.body;

    const planAmounts = { pro: 999, enterprise: 2999 };
    if (!plan || !paymentMethod || !Object.hasOwn(planAmounts, plan)) {
      return res.status(400).json({
        success: false,
        message: 'A valid paid plan and payment method are required',
      });
    }

    const validMethods = ['googlepay', 'phonepe', 'upi', 'netbanking', 'card'];
    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: `Invalid payment method. Accepted: ${validMethods.join(', ')}`,
      });
    }

    if (Number(amount) !== planAmounts[plan]) {
      return res.status(400).json({
        success: false,
        message: 'The amount does not match the selected plan',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const razorpayOrder = await createRazorpayOrder({
      userId: req.user._id,
      email: user.email,
      plan,
      amount: planAmounts[plan],
      paymentMethod,
    });

    const transaction = await Transaction.create({
      userId: req.user._id,
      orderId: razorpayOrder.orderId,
      amount: planAmounts[plan],
      plan,
      status: 'pending',
      paymentMethod,
    });

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        transactionId: transaction._id,
        orderId: razorpayOrder.orderId,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        plan: razorpayOrder.plan,
        paymentMethod: razorpayOrder.paymentMethod,
        keyId: process.env.RAZORPAY_KEY_ID,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Razorpay Order Creation Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create Razorpay order',
      error: error.message,
    });
  }
};

// @desc    Verify Razorpay Payment Signature
// @route   POST /api/payments/razorpay/verify
// @access  Private
export const verifyRazorpayPayment = async (req, res) => {
  try {
    const { transactionId, paymentId, orderId, signature } = req.body;

    if (!transactionId || !paymentId || !orderId || !signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: transactionId, paymentId, orderId, signature',
      });
    }

    // Verify payment signature
    const isSignatureValid = verifyPaymentSignature({ orderId, paymentId, signature });

    if (!isSignatureValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature',
      });
    }

    // Find and update transaction
    const transaction = await Transaction.findOne({ _id: transactionId, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    if (transaction.orderId !== orderId) {
      return res.status(400).json({ success: false, message: 'Payment order does not match this transaction' });
    }

    if (transaction.status === 'success' && transaction.paymentId === paymentId) {
      const user = await User.findById(req.user._id).select('subscriptionPlan tokenLimit');
      return res.status(200).json({
        success: true,
        message: 'Payment was already verified',
        data: {
          transactionId: transaction._id,
          paymentId,
          subscriptionPlan: user?.subscriptionPlan,
          tokenLimit: user?.tokenLimit,
        },
      });
    }

    // Fetch payment details from Razorpay
    let paymentDetails = await getPaymentDetails(paymentId);

    if (
      paymentDetails.status === 'authorized'
      && paymentDetails.order_id === orderId
      && paymentDetails.amount === transaction.amount * 100
      && paymentDetails.currency === transaction.currency
    ) {
      paymentDetails = await capturePayment(paymentId, transaction.amount * 100);
    }

    if (
      paymentDetails.status === 'captured'
      && paymentDetails.order_id === orderId
      && paymentDetails.amount === transaction.amount * 100
      && paymentDetails.currency === transaction.currency
    ) {
      // Update transaction
      transaction.paymentId = paymentId;
      transaction.status = 'success';
      await transaction.save();

      // Upgrade user subscription
      const user = await User.findById(transaction.userId);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found for this transaction' });
      }
      const currentPlan = user.subscriptionPlan;
      const currentRenewalAt = user.planRenewalAt;
      user.subscriptionPlan = transaction.plan;
      user.tokenLimit = transaction.plan === 'enterprise' ? 100000 : 25000;
      user.planUpgradedAt = new Date();
      const currentRenewal = currentPlan === transaction.plan && currentRenewalAt > new Date()
        ? currentRenewalAt
        : new Date();
      user.planRenewalAt = new Date(currentRenewal.getTime() + 30 * 24 * 60 * 60 * 1000);
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Payment verified successfully! Plan upgraded.',
        data: {
          transactionId: transaction._id,
          paymentId,
          subscriptionPlan: user.subscriptionPlan,
          tokenLimit: user.tokenLimit,
        },
      });
    } else {
      transaction.status = 'failed';
      await transaction.save();

      return res.status(400).json({
        success: false,
        message: 'Payment was not captured or did not match this order',
      });
    }
  } catch (error) {
    console.error('Payment Verification Error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: error.message,
    });
  }
};

export const markRazorpayPaymentFailure = async (req, res) => {
  const { orderId } = req.body;
  const transaction = await Transaction.findOne({
    _id: req.params.transactionId,
    userId: req.user._id,
    orderId,
    status: 'pending',
  });
  if (!transaction) {
    return res.status(404).json({ success: false, message: 'Pending payment transaction not found' });
  }
  transaction.status = 'failed';
  await transaction.save();
  return res.status(200).json({ success: true, message: 'Payment attempt marked as failed' });
};

export const downloadTransactionReceipt = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.transactionId,
      userId: req.user._id,
    });
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaction not found' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="synthoai-receipt-${transaction._id}.pdf"`);
    const document = new PDFDocument({ margin: 56 });
    document.on('error', (error) => {
      console.error('Receipt PDF generation failed:', error);
      if (!res.headersSent) res.status(500).json({ success: false, message: 'Unable to generate receipt' });
      else res.destroy(error);
    });
    document.pipe(res);
    document.fontSize(22).text('SynthoAI payment receipt');
    document.moveDown().fontSize(12).text(`Transaction: ${transaction._id}`);
    document.text(`Order: ${transaction.orderId}`);
    document.text(`Date: ${transaction.createdAt.toLocaleString()}`);
    document.text(`Plan: ${transaction.plan}`);
    document.text(`Amount: ${transaction.currency} ${transaction.amount}`);
    document.text(`Payment method: ${transaction.paymentMethod}`);
    document.text(`Status: ${transaction.status}`);
    if (transaction.paymentId) document.text(`Payment ID: ${transaction.paymentId}`);
    document.end();
    return undefined;
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to generate receipt' });
  }
};

// @desc    Get Available Payment Methods
// @route   GET /api/payments/methods
// @access  Public
export const getPaymentMethods = (req, res) => {
  try {
    const paymentMethods = [
      {
        id: 'googlepay',
        name: 'Google Pay',
        icon: 'google-pay',
        description: 'Pay using Google Pay',
      },
      {
        id: 'phonepe',
        name: 'PhonePe',
        icon: 'phonepe',
        description: 'Pay using PhonePe',
      },
      {
        id: 'upi',
        name: 'Other UPI Apps',
        icon: 'upi',
        description: 'Pay using any UPI app',
      },
      {
        id: 'netbanking',
        name: 'Net Banking',
        icon: 'netbanking',
        description: 'Pay using Net Banking',
      },
      {
        id: 'card',
        name: 'Debit/Credit Card',
        icon: 'card',
        description: 'Pay using Card',
      },
    ];

    res.status(200).json({
      success: true,
      data: paymentMethods,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payment methods',
      error: error.message,
    });
  }
};

// @desc    Get Transaction History
// @route   GET /api/payments/transactions
// @access  Private
export const getTransactionHistory = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      userId: req.user._id,
    })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      data: transactions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transaction history',
      error: error.message,
    });
  }
};

// @desc    Cancel Payment & Refund (if applicable)
// @route   POST /api/payments/refund
// @access  Private
export const refundPaymentController = async (req, res) => {
  try {
    const { transactionId } = req.body;

    if (!transactionId) {
      return res.status(400).json({
        success: false,
        message: 'transactionId is required',
      });
    }

    const transaction = await Transaction.findOne({ _id: transactionId, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found',
      });
    }

    // Only successful payments can be refunded
    if (transaction.status !== 'success') {
      return res.status(400).json({
        success: false,
        message: 'Only successful payments can be refunded',
      });
    }

    if (!transaction.paymentId) {
      return res.status(400).json({
        success: false,
        message: 'Payment ID not found for this transaction',
      });
    }

    // Initiate refund
    const refund = await refundPayment(transaction.paymentId, transaction.amount * 100);

    // Update transaction status
    transaction.status = 'failed'; // Mark as refunded
    await transaction.save();

    res.status(200).json({
      success: true,
      message: 'Refund initiated successfully',
      data: {
        refundId: refund.id,
        amount: transaction.amount,
        transactionId,
      },
    });
  } catch (error) {
    console.error('Refund Error:', error);
    res.status(500).json({
      success: false,
      message: 'Refund failed',
      error: error.message,
    });
  }
};