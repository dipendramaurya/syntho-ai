# Payment Setup Instructions

## Quick Start Guide

### Backend Setup

#### Step 1: Install Razorpay Dependency
```bash
cd backend
npm install razorpay
```

#### Step 2: Add Razorpay API Keys to `.env`
```env
RAZORPAY_KEY_ID=your_razorpay_key_id_from_dashboard
RAZORPAY_KEY_SECRET=your_razorpay_secret_key_from_dashboard
BACKEND_URL=http://localhost:5000
FRONTEND_URL=http://localhost:5173
```

#### Step 3: Verify Backend Routes
Routes are automatically registered in `src/routes/payment.routes.js`:
- `POST /api/payments/razorpay/create-order` - Create payment order
- `POST /api/payments/razorpay/verify` - Verify payment
- `GET /api/payments/methods` - Get available payment methods
- `GET /api/payments/transactions` - Get transaction history
- `POST /api/payments/refund` - Refund payment

### Frontend Setup

#### Step 1: Payment Modal is Ready
The `src/components/PaymentModal.jsx` is already integrated in the Pricing page.

#### Step 2: Payment Methods
Available payment methods displayed to users:
1. 💳 Google Pay
2. 💳 PhonePe
3. 💳 Other UPI Apps (BHIM, Paytm, WhatsApp Pay, etc.)
4. 🏦 Net Banking
5. 💳 Debit/Credit Card

#### Step 3: Test the Payment Flow
1. Start both backend and frontend
2. Go to Pricing page
3. Click "Upgrade to Pro" or "Upgrade to Enterprise"
4. Select a payment method
5. Click "Pay Now"
6. Complete payment in the Razorpay Checkout popup

### Getting Razorpay API Keys

1. Go to https://razorpay.com/dashboard
2. Sign up or log in
3. Navigate to Settings → API Keys
4. Copy:
   - Key ID (starts with `rzp_live_` or `rzp_test_`)
   - Key Secret (keep safe, never share)
5. Add to backend `.env` file

### Testing with Test Keys

For testing without real payments:
```env
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=test_secret_xxxxxxxxxxxxx
```

Use these test card details in Razorpay test mode:
- Card: `4111 1111 1111 1111`
- Expiry: Any future date
- CVV: Any 3 digits

### File Structure Changes

```
backend/
├── src/
│   ├── models/
│   │   └── Transaction.js          (UPDATED - added paymentMethod field)
│   ├── controllers/
│   │   └── payment.controller.js   (UPDATED - added new functions)
│   ├── services/
│   │   ├── razorpay.service.js     (NEW)
│   │   └── stripe.service.js       (existing)
│   └── routes/
│       └── payment.routes.js       (UPDATED - added new routes)

frontend/
├── src/
│   ├── components/
│   │   └── PaymentModal.jsx        (NEW)
│   ├── hooks/
│   │   └── usePayment.js           (NEW)
│   └── pages/
│       └── Pricing.jsx             (UPDATED - integrated payment modal)
```

### Key Features

✅ **Multiple Payment Methods**
- Google Pay (UPI)
- PhonePe (UPI)
- All UPI Apps support
- Net Banking (all major Indian banks)
- Debit/Credit Cards

✅ **Secure**
- Razorpay signature verification
- Encrypted transactions
- PCI DSS compliant

✅ **User Experience**
- Simple payment modal
- Multiple payment options
- Instant confirmation
- Transaction history tracking

✅ **Admin Features**
- Transaction history for each user
- Refund capability
- Transaction status tracking

### Troubleshooting

**Issue: "Invalid payment signature"**
- Solution: Verify RAZORPAY_KEY_SECRET is correct and matches your Razorpay account

**Issue: Razorpay Checkout doesn't open**
- Solution: Check that the backend has matching Razorpay test/live key ID and secret, then restart it

**Issue: Payment verified but user not upgraded**
- Solution: Check database connection and User model

### Support

For issues with Razorpay:
- Visit: https://razorpay.com/docs/
- Contact: support@razorpay.com

For issues with the implementation:
- Check backend console logs
- Check browser console (F12)
- Verify all .env variables are set