import Razorpay from 'razorpay';
import crypto from 'crypto';

// Initialize Razorpay with API keys from environment variables
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'dummy_razorpay_key_id',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_razorpay_key_secret',
});

/**
 * Create a Razorpay Order for subscription upgrade
 * @param {Object} options 
 * @param {string} options.userId - User ID making the payment
 * @param {string} options.email - User email
 * @param {string} options.plan - Plan name ('pro' or 'enterprise')
 * @param {number} options.amount - Amount in INR (will be converted to paise)
 * @param {string} options.paymentMethod - Payment method to use
 * @returns {Promise<Object>} - Razorpay order object with payment links
 */
export const createRazorpayOrder = async ({ userId, email, plan, amount, paymentMethod }) => {
  try {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
    }

    const amountInPaise = amount * 100; // Convert INR to paise

    const orderOptions = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
      notes: {
        userId: userId.toString(),
        plan,
        paymentMethod,
      },
    };

    const order = await razorpay.orders.create(orderOptions);

    return {
      orderId: order.id,
      amount: amountInPaise,
      currency: 'INR',
      plan,
      paymentMethod,
      email,
    };
  } catch (error) {
    console.error('Razorpay Service Error:', error);
    throw new Error(error.message.startsWith('Razorpay is not configured')
      ? error.message
      : `Razorpay order creation failed: ${error.message}`);
  }
};

/**
 * Verify payment signature from Razorpay webhook
 * @param {Object} options 
 * @param {string} options.orderId - Razorpay Order ID
 * @param {string} options.paymentId - Razorpay Payment ID
 * @param {string} options.signature - Razorpay Signature
 * @returns {boolean} - True if signature is valid
 */
export const verifyPaymentSignature = ({ orderId, paymentId, signature }) => {
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret || !orderId || !paymentId || !signature) return false;

    const body = orderId + '|' + paymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    const expected = Buffer.from(expectedSignature, 'hex');
    const actual = Buffer.from(signature, 'hex');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch (error) {
    console.error('Signature Verification Error:', error);
    return false;
  }
};

/**
 * Capture payment if auto-capture is not enabled
 * @param {string} paymentId - Razorpay Payment ID
 * @param {number} amount - Amount in paise
 * @returns {Promise<Object>} - Captured payment object
 */
export const capturePayment = async (paymentId, amount) => {
  try {
    const capturedPayment = await razorpay.payments.capture(paymentId, amount);
    return capturedPayment;
  } catch (error) {
    console.error('Payment Capture Error:', error);
    throw new Error(`Payment capture failed: ${error.message}`);
  }
};

/**
 * Fetch payment details from Razorpay
 * @param {string} paymentId - Razorpay Payment ID
 * @returns {Promise<Object>} - Payment details
 */
export const getPaymentDetails = async (paymentId) => {
  try {
    const payment = await razorpay.payments.fetch(paymentId);
    return payment;
  } catch (error) {
    console.error('Fetch Payment Error:', error);
    throw new Error(`Failed to fetch payment details: ${error.message}`);
  }
};

/**
 * Refund a payment
 * @param {string} paymentId - Razorpay Payment ID
 * @param {number} amount - Amount to refund in paise (optional, full refund if not specified)
 * @returns {Promise<Object>} - Refund object
 */
export const refundPayment = async (paymentId, amount = null) => {
  try {
    const refundOptions = {
      notes: {
        refund_reason: 'Plan upgrade cancellation',
      },
    };

    if (amount) {
      refundOptions.amount = amount;
    }

    const refund = await razorpay.payments.refund(paymentId, refundOptions);
    return refund;
  } catch (error) {
    console.error('Refund Error:', error);
    throw new Error(`Refund failed: ${error.message}`);
  }
};