import express from 'express';
import {
  createOrder,
  verifyPayment,
  createCheckout,
  createRazorpayOrderController,
  verifyRazorpayPayment,
  getPaymentMethods,
  getTransactionHistory,
  refundPaymentController,
  markRazorpayPaymentFailure,
  downloadTransactionReceipt,
  downgradeToFreePlan,
} from '../controllers/payment.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// Existing routes (Stripe)
router.post('/create-order', protect, createOrder);
router.post('/verify', protect, verifyPayment);
router.post('/checkout', protect, createCheckout);
router.post('/downgrade', protect, downgradeToFreePlan);

// Razorpay routes with support for multiple payment methods
router.post('/razorpay/create-order', protect, createRazorpayOrderController);
router.post('/razorpay/verify', protect, verifyRazorpayPayment);
router.post('/razorpay/:transactionId/failure', protect, markRazorpayPaymentFailure);

// Payment methods and history
router.get('/methods', getPaymentMethods);
router.get('/transactions', protect, getTransactionHistory);
router.get('/transactions/:transactionId/receipt', protect, downloadTransactionReceipt);

// Refund route
router.post('/refund', protect, refundPaymentController);

export default router;