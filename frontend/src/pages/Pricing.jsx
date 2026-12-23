import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { upgradePlan } from '../services/aiService';
import PaymentModal from '../components/PaymentModal';

const plans = [
  { id: 'free', name: 'Free', price: '₹0', amount: 0, description: 'Perfect for trying out the platform.', limit: '5,000 tokens' },
  { id: 'pro', name: 'Pro', price: '₹999', amount: 999, description: 'Best for creators shipping daily content.', limit: '25,000 tokens' },
  { id: 'enterprise', name: 'Enterprise', price: '₹2999', amount: 2999, description: 'Powerful for teams and agencies.', limit: '100,000 tokens' },
];

export default function Pricing() {
  const { refreshUser, user } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const handleUpgrade = async (plan) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/pricing' } } });
      return;
    }

    if (plan.id === 'free') {
      setLoading(plan.id);
      try {
        const response = await upgradePlan(plan.id);
        setMessage(response.message || 'Plan switched');
        await refreshUser();
      } catch (error) {
        setMessage(error.response?.data?.message || 'Unable to switch plan');
      } finally {
        setLoading('');
      }
      return;
    }

    // Open payment modal for paid plans
    setSelectedPlan(plan);
    setPaymentModalOpen(true);
  };

  const handlePaymentSuccess = async () => {
    try {
      await refreshUser();
      setMessage('Plan upgraded successfully!');
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  return (
    <div>
      <h2 className="section-title">Choose your plan</h2>
      <p className="muted">Upgrade whenever your content demands grow.</p>
      {message ? <div className="card" style={{ marginBottom: 16 }}>{message}</div> : null}
      <div className="plans-grid">
        {plans.map((plan) => (
          <div key={plan.id} className="card">
            <h3>{plan.name}</h3>
            <p className="muted">{plan.description}</p>
            <h2>{plan.price}</h2>
            <p>{plan.limit}</p>
            <Button 
              onClick={() => handleUpgrade(plan)} 
              disabled={loading === plan.id || user?.subscriptionPlan === plan.id}
            >
              {loading === plan.id 
                ? 'Processing...' 
                : user?.subscriptionPlan === plan.id 
                ? 'Current plan' 
                : `Upgrade to ${plan.name}`}
            </Button>
          </div>
        ))}
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        plan={selectedPlan?.id}
        amount={selectedPlan?.amount}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
}
