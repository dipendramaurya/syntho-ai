import { useEffect, useState } from 'react';
import { XCircle } from 'lucide-react';
import {
  createRazorpayOrder,
  reportPaymentFailure,
  getPaymentMethods,
  verifyRazorpayPayment,
} from '../services/paymentService';

const loadRazorpayScript = () => new Promise((resolve) => {
  if (window.Razorpay) {
    resolve(true);
    return;
  }

  const existingScript = document.querySelector('script[data-razorpay-checkout]');
  if (existingScript) {
    if (existingScript.dataset.loaded === 'true') {
      resolve(Boolean(window.Razorpay));
      return;
    }
    existingScript.addEventListener('load', () => resolve(true), { once: true });
    existingScript.addEventListener('error', () => resolve(false), { once: true });
    return;
  }

  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.async = true;
  script.dataset.razorpayCheckout = 'true';
  script.onload = () => {
    script.dataset.loaded = 'true';
    resolve(true);
  };
  script.onerror = () => {
    script.remove();
    resolve(false);
  };
  document.body.appendChild(script);
});

export default function PaymentModal({ isOpen, onClose, plan, amount, onPaymentSuccess }) {
  const [selectedMethod, setSelectedMethod] = useState('');
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [methodsLoading, setMethodsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;

    let active = true;
    setMethodsLoading(true);
    setError('');

    getPaymentMethods()
      .then((methods) => {
        if (!active) return;
        setPaymentMethods(methods);
        setSelectedMethod((current) => (
          methods.some((method) => method.id === current) ? current : methods[0]?.id || ''
        ));
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Unable to load payment methods.');
        }
      })
      .finally(() => {
        if (active) setMethodsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  const handlePayment = async () => {
    if (!selectedMethod) {
      setError('Please select a payment method.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const order = await createRazorpayOrder({ plan, amount, paymentMethod: selectedMethod });
      if (!order.keyId || !order.orderId || !order.transactionId) {
        throw new Error('The payment order response is incomplete. Check your Razorpay configuration.');
      }

      if (!(await loadRazorpayScript())) {
        throw new Error('Razorpay Checkout could not load. Check your internet connection and try again.');
      }

      const checkoutMethod = ['googlepay', 'phonepe', 'upi'].includes(selectedMethod)
        ? 'upi'
        : selectedMethod;
      const methodName = paymentMethods.find((method) => method.id === selectedMethod)?.name || 'Payment';
      const checkout = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'SynthoAI',
        description: `Upgrade to ${plan.toUpperCase()}`,
        order_id: order.orderId,
        prefill: { email: order.email || '' },
        theme: { color: '#2dd4bf' },
        config: {
          display: {
            blocks: {
              selectedMethod: {
                name: methodName,
                instruments: [{ method: checkoutMethod }],
              },
            },
            sequence: ['block.selectedMethod'],
            preferences: { show_default_blocks: false },
          },
        },
        handler: async (paymentResponse) => {
          try {
            const result = await verifyRazorpayPayment({
              transactionId: order.transactionId,
              paymentId: paymentResponse.razorpay_payment_id,
              orderId: paymentResponse.razorpay_order_id,
              signature: paymentResponse.razorpay_signature,
            });
            await onPaymentSuccess?.(result);
            onClose();
          } catch (verificationError) {
            setError(
              verificationError.response?.data?.message
              || verificationError.message
              || 'Payment verification failed. Contact support before trying again.'
            );
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await reportPaymentFailure(order.transactionId, order.orderId);
            } catch (failureError) {
              console.error('Unable to record dismissed payment attempt:', failureError);
            }
            setLoading(false);
          },
        },
      });

      checkout.on('payment.failed', async (paymentError) => {
        try {
          await reportPaymentFailure(order.transactionId, order.orderId);
        } catch (failureError) {
          console.error('Unable to record failed payment attempt:', failureError);
        }
        setError(paymentError.error?.description || 'Payment failed. Please try again.');
        setLoading(false);
      });
      checkout.open();
    } catch (paymentError) {
      setError(paymentError.response?.data?.message || paymentError.message || 'Unable to start payment.');
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="payment-overlay" role="presentation">
      <section className="payment-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-title">
        <div className="payment-header">
          <h2 id="payment-title">Upgrade to {plan ? plan.toUpperCase() : 'PRO'}</h2>
          <button type="button" className="payment-close" onClick={onClose} aria-label="Close payment dialog" disabled={loading}>
            <XCircle size={24} />
          </button>
        </div>

        <div className="payment-amount">
          <span>Amount to pay</span>
          <strong>₹{Number(amount || 0).toLocaleString('en-IN')}</strong>
        </div>

        {error && <p className="payment-error" role="alert">{error}</p>}

        <label className="payment-method-label" htmlFor="payment-method">Payment method</label>
        <select
          id="payment-method"
          className="payment-method-select"
          value={selectedMethod}
          onChange={(event) => setSelectedMethod(event.target.value)}
          disabled={methodsLoading || loading || paymentMethods.length === 0}
        >
          {methodsLoading && <option value="">Loading payment methods...</option>}
          {!methodsLoading && paymentMethods.length === 0 && <option value="">No payment methods available</option>}
          {paymentMethods.map((method) => (
            <option value={method.id} key={method.id}>{method.name} — {method.description}</option>
          ))}
        </select>

        <p className="payment-security-note">Your payment is processed securely by Razorpay.</p>

        <div className="payment-actions">
          <button type="button" className="payment-cancel" onClick={onClose} disabled={loading}>Cancel</button>
          <button
            type="button"
            className="payment-submit"
            onClick={handlePayment}
            disabled={loading || methodsLoading || paymentMethods.length === 0}
          >
            {loading ? 'Processing...' : 'Pay securely'}
          </button>
        </div>
      </section>
    </div>
  );
}
