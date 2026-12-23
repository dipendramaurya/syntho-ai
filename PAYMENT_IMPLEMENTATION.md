# Payment Integration Implementation Guide

## Overview
This implementation adds multiple payment methods to the plan upgrade feature of SynthoAI:
- **Google Pay**
- **PhonePe**
- **Other UPI Apps** (BHIM, Paytm, WhatsApp Pay, etc.)
- **Net Banking**
- **Debit/Credit Card**

## Tech Stack
- **Payment Gateway**: Razorpay (supports all Indian payment methods)
- **Backend**: Node.js/Express
- **Frontend**: React with Vite
- **Database**: MongoDB (for transaction records)

## Backend Setup

### 1. Install Dependencies
```bash
cd backend
npm install razorpay
```

### 2. Environment Variables
Add the following to your `.env` file:

```env
# Razorpay API Keys (get from https://razorpay.com/dashboard)
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# URLs for payment callback
BACKEND_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173
```

### 3. Files Modified/Created

#### Modified Files:
1. **`src/models/Transaction.js`**
   - Added `paymentMethod` field to track which payment method was used
   - Enum: `['stripe', 'razorpay', 'googlepay', 'phonepe', 'upi', 'netbanking']`

2. **`src/controllers/payment.controller.js`**
   - Added `createRazorpayOrderController()` - Create orders for Razorpay
   - Added `verifyRazorpayPayment()` - Verify payment signatures
   - Added `getPaymentMethods()` - Get list of available payment methods
   - Added `getTransactionHistory()` - Fetch user's transaction history
   - Added `refundPaymentController()` - Handle refunds

3. **`src/routes/payment.routes.js`**
   - New route: `POST /api/payments/razorpay/create-order`
   - New route: `POST /api/payments/razorpay/verify`
   - New route: `GET /api/payments/methods`
   - New route: `GET /api/payments/transactions`
   - New route: `POST /api/payments/refund`

#### New Files:
1. **`src/services/razorpay.service.js`**
   - `createRazorpayOrder()` - Create Razorpay orders
   - `verifyPaymentSignature()` - Verify Razorpay signatures
   - `capturePayment()` - Capture authorized payments
   - `getPaymentDetails()` - Fetch payment info
   - `refundPayment()` - Process refunds

## Frontend Setup

### 1. Files Created/Modified

#### New Files:
1. **`src/components/PaymentModal.jsx`**
   - Modal component for selecting payment methods
   - Displays all available payment options
   - Handles payment initiation
   - Shows error messages

2. **`src/hooks/usePayment.js`**
   - Custom hook for payment operations
   - `initiatePayment()` - Start payment process
   - `verifyPayment()` - Verify payment after completion
   - `getTransactionHistory()` - Fetch transactions
   - `refundPayment()` - Request refund

#### Modified Files:
1. **`src/pages/Pricing.jsx`**
   - Integrated `PaymentModal` component
   - Updated prices to INR (₹)
   - Added payment flow for pro and enterprise plans
   - Shows current plan selection

### 2. Usage in Components

```jsx
import PaymentModal from '../components/PaymentModal';
import { usePayment } from '../hooks/usePayment';

export default function MyComponent() {
  const [showPayment, setShowPayment] = useState(false);
  const { initiatePayment, verifyPayment } = usePayment();

  const handleUpgrade = async () => {
    try {
      const paymentData = await initiatePayment('pro', 999, 'googlepay');
      // Payment link will open in new window
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <>
      <button onClick={() => setShowPayment(true)}>Upgrade</button>
      <PaymentModal
        isOpen={showPayment}
        onClose={() => setShowPayment(false)}
        plan="pro"
        amount={999}
        onPaymentSuccess={handleUpgrade}
      />
    </>
  );
}
```

## API Endpoints

### 1. Create Razorpay Order
**POST** `/api/payments/razorpay/create-order`

Request:
```json
{
  "plan": "pro",
  "amount": 999,
  "paymentMethod": "googlepay"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "transactionId": "mongo_transaction_id",
    "orderId": "razorpay_order_id",
    "paymentLinkId": "razorpay_payment_link_id",
    "paymentLinkUrl": "https://rzp.io/...",
    "amount": 99900,
    "currency": "INR",
    "plan": "pro",
    "paymentMethod": "googlepay",
    "keyId": "razorpay_key_id"
  }
}
```

### 2. Verify Payment
**POST** `/api/payments/razorpay/verify`

Request:
```json
{
  "transactionId": "mongo_transaction_id",
  "paymentId": "pay_xxxxx",
  "orderId": "order_xxxxx",
  "signature": "signature_from_razorpay"
}
```

Response (Success):
```json
{
  "success": true,
  "message": "Payment verified successfully! Plan upgraded.",
  "data": {
    "transactionId": "mongo_transaction_id",
    "paymentId": "pay_xxxxx",
    "subscriptionPlan": "pro",
    "tokenLimit": 25000
  }
}
```

### 3. Get Payment Methods
**GET** `/api/payments/methods`

Response:
```json
{
  "success": true,
  "data": [
    {
      "id": "googlepay",
      "name": "Google Pay",
      "icon": "google-pay",
      "description": "Pay using Google Pay"
    },
    {
      "id": "phonepe",
      "name": "PhonePe",
      "icon": "phonepe",
      "description": "Pay using PhonePe"
    },
    // ... more methods
  ]
}
```

### 4. Get Transaction History
**GET** `/api/payments/transactions`

Response:
```json
{
  "success": true,
  "data": [
    {
      "_id": "transaction_id",
      "userId": "user_id",
      "orderId": "order_id",
      "paymentId": "payment_id",
      "amount": 999,
      "plan": "pro",
      "paymentMethod": "googlepay",
      "status": "success",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ]
}
```

### 5. Refund Payment
**POST** `/api/payments/refund`

Request:
```json
{
  "transactionId": "mongo_transaction_id"
}
```

Response:
```json
{
  "success": true,
  "message": "Refund initiated successfully",
  "data": {
    "refundId": "rfnd_xxxxx",
    "amount": 999,
    "transactionId": "mongo_transaction_id"
  }
}
```

## Payment Flow

1. User selects a paid plan on Pricing page
2. PaymentModal opens showing 5 payment method options
3. User selects preferred payment method (Google Pay, PhonePe, UPI, Net Banking, or Card)
4. System creates a Razorpay order with payment link
5. Payment link opens in new window
6. User completes payment on Razorpay
7. After payment, system verifies signature and updates:
   - Transaction status to "success"
   - User subscription plan
   - User token limit
8. User is redirected back with success message

## Payment Methods Details

### Google Pay
- Supports linked bank accounts
- Fast and secure
- Requires Google account

### PhonePe
- India's most popular UPI app
- Instant payment confirmation
- Works with any bank account

### UPI (Other Apps)
- BHIM
- Paytm
- WhatsApp Pay
- Mobikwik
- Amazon Pay
- And all other UPI-enabled apps

### Net Banking
- Direct bank transfer
- Supports all major Indian banks
- Traditional payment method

### Debit/Credit Card
- International cards supported
- 3D Secure for security

## Testing

### Razorpay Test Mode
For testing, use these credentials:
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=test_secret_xxxxxxxxxxxxx
```

Test payment details:
- Card: `4111 1111 1111 1111`
- Expiry: Any future date
- CVV: Any 3 digits

## Security Considerations

1. **Signature Verification**: All Razorpay webhooks are signature-verified
2. **Environment Variables**: Never commit API keys; use `.env` files
3. **HTTPS Only**: Always use HTTPS in production
4. **Database**: Transaction records are securely stored in MongoDB
5. **User Verification**: All payment endpoints require authentication (`protect` middleware)

## Troubleshooting

### "Invalid payment signature"
- Verify `RAZORPAY_KEY_SECRET` is correct
- Check signature calculation in `verifyPaymentSignature()`

### Payment link not working
- Confirm `BACKEND_URL` and `FRONTEND_URL` in `.env`
- Check Razorpay callback settings

### Transaction not found
- Ensure transaction is created before payment verification
- Check MongoDB connection

## Future Enhancements

1. **Webhook Implementation**: Handle Razorpay webhooks for async verification
2. **Invoice Generation**: Auto-generate invoices after successful payment
3. **Subscription Management**: Auto-renewal for subscriptions
4. **Analytics**: Payment analytics and reporting
5. **Email Notifications**: Confirmation emails for payments
6. **Multiple Currencies**: Support for international payments