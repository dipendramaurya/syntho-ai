## Payment Integration Examples

### Example 1: Using PaymentModal in a Component

```jsx
import { useState } from 'react';
import PaymentModal from '../components/PaymentModal';

export default function PricingCard({ plan, price }) {
  const [showPayment, setShowPayment] = useState(false);

  return (
    <div className="pricing-card">
      <h3>{plan}</h3>
      <h2>{price}</h2>
      
      <button onClick={() => setShowPayment(true)}>
        Upgrade Now
      </button>

      <PaymentModal
        isOpen={showPayment}
        onClose={() => setShowPayment(false)}
        plan={plan}
        amount={parseInt(price)}
        onPaymentSuccess={() => {
          // Handle successful payment
          setShowPayment(false);
          window.location.href = '/dashboard';
        }}
      />
    </div>
  );
}
```

---

### Example 2: Using usePayment Hook

```jsx
import { useState } from 'react';
import { usePayment } from '../hooks/usePayment';

export default function PaymentForm() {
  const [plan, setPlan] = useState('pro');
  const [amount, setAmount] = useState(999);
  const [method, setMethod] = useState('googlepay');
  
  const {
    loading,
    error,
    success,
    initiatePayment,
    clearError,
    clearSuccess
  } = usePayment();

  const handlePay = async () => {
    try {
      const paymentData = await initiatePayment(plan, amount, method);
      
      // Open payment link
      window.open(paymentData.paymentLinkUrl, '_blank');
      
      // Store for later verification
      localStorage.setItem('transactionId', paymentData.transactionId);
      localStorage.setItem('orderId', paymentData.orderId);
    } catch (err) {
      console.error('Payment failed:', err);
    }
  };

  return (
    <div>
      {error && (
        <div className="error-box">
          {error}
          <button onClick={clearError}>Dismiss</button>
        </div>
      )}

      {success && (
        <div className="success-box">
          Payment successful!
          <button onClick={clearSuccess}>Dismiss</button>
        </div>
      )}

      <select value={method} onChange={(e) => setMethod(e.target.value)}>
        <option value="googlepay">Google Pay</option>
        <option value="phonepe">PhonePe</option>
        <option value="upi">UPI</option>
        <option value="netbanking">Net Banking</option>
        <option value="card">Card</option>
      </select>

      <button onClick={handlePay} disabled={loading}>
        {loading ? 'Processing...' : 'Pay ₹' + amount}
      </button>
    </div>
  );
}
```

---

### Example 3: Payment Verification Handler

```jsx
import { useEffect, useState } from 'react';
import { usePayment } from '../hooks/usePayment';
import { useSearchParams } from 'react-router-dom';

export default function PaymentCallback() {
  const [searchParams] = useSearchParams();
  const { verifyPayment, loading } = usePayment();
  const [status, setStatus] = useState('verifying');

  useEffect(() => {
    const verifyAndUpgrade = async () => {
      try {
        const transactionId = localStorage.getItem('transactionId');
        const paymentId = searchParams.get('razorpay_payment_id');
        const orderId = localStorage.getItem('orderId');
        const signature = searchParams.get('razorpay_signature');

        if (!transactionId || !paymentId || !signature) {
          setStatus('error');
          return;
        }

        const result = await verifyPayment(
          transactionId,
          paymentId,
          orderId,
          signature
        );

        setStatus('success');
        localStorage.removeItem('transactionId');
        localStorage.removeItem('orderId');
      } catch (err) {
        console.error('Verification failed:', err);
        setStatus('failed');
      }
    };

    verifyAndUpgrade();
  }, [searchParams, verifyPayment]);

  return (
    <div className="payment-callback">
      {status === 'verifying' && (
        <div>
          <h2>Verifying Payment...</h2>
          <p>Please wait while we confirm your payment.</p>
        </div>
      )}

      {status === 'success' && (
        <div className="success">
          <h2>✓ Payment Successful!</h2>
          <p>Your plan has been upgraded.</p>
          <button onClick={() => window.location.href = '/dashboard'}>
            Go to Dashboard
          </button>
        </div>
      )}

      {status === 'failed' && (
        <div className="error">
          <h2>✗ Payment Verification Failed</h2>
          <p>We couldn't verify your payment. Please try again.</p>
          <button onClick={() => window.location.href = '/pricing'}>
            Back to Pricing
          </button>
        </div>
      )}
    </div>
  );
}
```

---

### Example 4: Transaction History Component

```jsx
import { useEffect, useState } from 'react';
import { usePayment } from '../hooks/usePayment';

export default function TransactionHistory() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { getTransactionHistory } = usePayment();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await getTransactionHistory();
        setTransactions(history);
      } catch (err) {
        console.error('Failed to load transactions:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [getTransactionHistory]);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="transaction-history">
      <h2>Transaction History</h2>
      
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Amount</th>
            <th>Plan</th>
            <th>Method</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map(tx => (
            <tr key={tx._id}>
              <td>{new Date(tx.createdAt).toLocaleDateString()}</td>
              <td>₹{tx.amount}</td>
              <td>{tx.plan.toUpperCase()}</td>
              <td>
                {tx.paymentMethod === 'googlepay' && '💳 Google Pay'}
                {tx.paymentMethod === 'phonepe' && '📱 PhonePe'}
                {tx.paymentMethod === 'upi' && '🔄 UPI'}
                {tx.paymentMethod === 'netbanking' && '🏦 Net Banking'}
                {tx.paymentMethod === 'card' && '💳 Card'}
              </td>
              <td>
                {tx.status === 'success' && '✓ Success'}
                {tx.status === 'pending' && '⏳ Pending'}
                {tx.status === 'failed' && '✗ Failed'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

### Example 5: Refund Request Component

```jsx
import { useState } from 'react';
import { usePayment } from '../hooks/usePayment';

export default function RefundRequest({ transactionId, amount }) {
  const { refundPayment, loading, success, error } = usePayment();
  const [showConfirm, setShowConfirm] = useState(false);

  const handleRefund = async () => {
    try {
      await refundPayment(transactionId);
      setShowConfirm(false);
    } catch (err) {
      console.error('Refund failed:', err);
    }
  };

  return (
    <div className="refund-section">
      {!showConfirm ? (
        <button onClick={() => setShowConfirm(true)} className="refund-btn">
          Request Refund
        </button>
      ) : (
        <div className="confirm-dialog">
          <p>Refund ₹{amount} for this transaction?</p>
          <p className="note">This action cannot be undone.</p>
          
          <div className="actions">
            <button 
              onClick={handleRefund} 
              disabled={loading}
              className="confirm"
            >
              {loading ? 'Processing...' : 'Confirm Refund'}
            </button>
            <button 
              onClick={() => setShowConfirm(false)}
              className="cancel"
            >
              Cancel
            </button>
          </div>

          {success && <p className="success-msg">Refund initiated successfully!</p>}
          {error && <p className="error-msg">{error}</p>}
        </div>
      )}
    </div>
  );
}
```

---

### Example 6: Payment Method Selector

```jsx
import { useState } from 'react';
import { usePayment } from '../hooks/usePayment';

const PAYMENT_METHODS = [
  {
    id: 'googlepay',
    name: 'Google Pay',
    icon: '💳',
    description: 'Fast & secure UPI payment'
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    icon: '📱',
    description: 'Most popular payment app'
  },
  {
    id: 'upi',
    name: 'UPI Apps',
    icon: '🔄',
    description: 'BHIM, Paytm, WhatsApp Pay, etc.'
  },
  {
    id: 'netbanking',
    name: 'Net Banking',
    icon: '🏦',
    description: 'Direct bank transfer'
  },
  {
    id: 'card',
    name: 'Debit/Credit Card',
    icon: '💳',
    description: 'Visa, Mastercard, etc.'
  }
];

export default function PaymentMethodSelector({ onSelect }) {
  const [selected, setSelected] = useState('googlepay');

  const handleSelect = (methodId) => {
    setSelected(methodId);
    onSelect(methodId);
  };

  return (
    <div className="payment-methods">
      <h3>Select Payment Method</h3>
      
      <div className="methods-grid">
        {PAYMENT_METHODS.map(method => (
          <button
            key={method.id}
            onClick={() => handleSelect(method.id)}
            className={`method-card ${selected === method.id ? 'selected' : ''}`}
          >
            <div className="icon">{method.icon}</div>
            <div className="name">{method.name}</div>
            <div className="description">{method.description}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
```

---

### Example 7: Complete Payment Flow Component

```jsx
import { useState } from 'react';
import PaymentMethodSelector from './PaymentMethodSelector';
import { usePayment } from '../hooks/usePayment';

export default function CompletePaymentFlow({ plan, amount }) {
  const [step, setStep] = useState(1); // 1: Select, 2: Pay, 3: Verify
  const [method, setMethod] = useState('googlepay');
  const [loading, setLoading] = useState(false);
  const { initiatePayment } = usePayment();

  const handleProceed = async () => {
    setLoading(true);
    try {
      const paymentData = await initiatePayment(plan, amount, method);
      
      // Open payment window
      const popup = window.open(paymentData.paymentLinkUrl, 'payment_window', 
        'width=600,height=700');
      
      // Check if popup was blocked
      if (!popup || popup.closed) {
        alert('Payment window blocked. Please allow pop-ups and try again.');
        setLoading(false);
        return;
      }

      // Set step to verify
      setStep(3);

      // Store transaction data
      sessionStorage.setItem('currentTransaction', JSON.stringify({
        transactionId: paymentData.transactionId,
        orderId: paymentData.orderId
      }));

    } catch (err) {
      alert('Payment initiation failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="payment-flow">
      {step === 1 && (
        <div>
          <PaymentMethodSelector onSelect={setMethod} />
          <button 
            onClick={() => setStep(2)}
            className="next-btn"
          >
            Continue
          </button>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="order-summary">
            <h3>Order Summary</h3>
            <p>Plan: {plan.toUpperCase()}</p>
            <p>Amount: ₹{amount}</p>
            <p>Method: {PAYMENT_METHODS.find(m => m.id === method)?.name}</p>
          </div>
          
          <button 
            onClick={handleProceed}
            disabled={loading}
            className="pay-btn"
          >
            {loading ? 'Initiating...' : `Pay ₹${amount}`}
          </button>

          <button 
            onClick={() => setStep(1)}
            className="back-btn"
          >
            Back
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="verifying">
          <h3>Completing Payment</h3>
          <p>Payment window is open. Please complete your payment there.</p>
          <p>After payment, you'll be redirected automatically.</p>
        </div>
      )}
    </div>
  );
}
```

---

## Integration Checklist

- [ ] Install `razorpay` package
- [ ] Add RAZORPAY API keys to `.env`
- [ ] Import `PaymentModal` in Pricing page
- [ ] Import `usePayment` hook where needed
- [ ] Test payment flow with test keys
- [ ] Update prices in Pricing component
- [ ] Add transaction history page
- [ ] Setup success/error pages
- [ ] Deploy with live API keys

---

These examples should help you integrate payments anywhere in your application!