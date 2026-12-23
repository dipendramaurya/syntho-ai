import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import PaymentModal from '../components/PaymentModal';
import { downloadReceipt, getBillingHistory } from '../services/billingService';

export default function Billing() {
  const { user, refreshUser } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [retryPlan, setRetryPlan] = useState('');

  const loadHistory = async () => {
    try {
      setTransactions(await getBillingHistory());
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load billing history.');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const download = async (transaction) => {
    try {
      const blob = await downloadReceipt(transaction._id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `synthoai-receipt-${transaction._id}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to download receipt.');
    }
  };

  const renewalAt = user?.planRenewalAt ? new Date(user.planRenewalAt) : null;

  return (
    <section className="workspace-page">
      <header className="favorites-header">
        <div>
          <span className="favorites-eyebrow">SUBSCRIPTION</span>
          <h2 className="section-title">Billing & payments</h2>
          <p className="muted">View payment attempts, retry a failed payment, and download receipts.</p>
        </div>
      </header>
      <article className="card billing-plan">
        <div><span className="muted">Current plan</span><strong>{user?.subscriptionPlan || 'free'}</strong></div>
        <div><span className="muted">Renews on</span><strong>{renewalAt ? renewalAt.toLocaleDateString() : 'No renewal scheduled'}</strong></div>
        {user?.subscriptionPlan !== 'free' && (
          <button className="btn btn-primary btn-small" type="button" onClick={() => setRetryPlan(user.subscriptionPlan)}>Renew plan</button>
        )}
        {renewalAt && renewalAt <= new Date(Date.now() + 7 * 86400000) && (
          <p className="usage-alert" role="status">Your plan is due soon. Renew manually to keep your plan benefits.</p>
        )}
      </article>
      {error && <div className="favorites-message favorites-message-error" role="alert">{error}</div>}
      {notice && <div className="favorites-message" role="status">{notice}</div>}
      <div className="billing-transactions">
        {transactions.length === 0 ? (
          <article className="card"><p className="muted">No payment transactions yet.</p></article>
        ) : transactions.map((transaction) => (
          <article className="card billing-transaction" key={transaction._id}>
            <div>
              <strong>{transaction.plan.toUpperCase()} plan · ₹{transaction.amount.toLocaleString('en-IN')}</strong>
              <span className="muted">{new Date(transaction.createdAt).toLocaleString()}</span>
            </div>
            <span className={`billing-status billing-status-${transaction.status}`}>{transaction.status}</span>
            <span className="muted">{transaction.paymentMethod}</span>
            <div className="billing-actions">
              {transaction.status === 'success' && (
                <button className="btn btn-secondary btn-small" type="button" onClick={() => download(transaction)}>Download receipt</button>
              )}
              {transaction.status === 'failed' && (
                <button className="btn btn-primary btn-small" type="button" onClick={() => setRetryPlan(transaction.plan)}>Retry payment</button>
              )}
            </div>
          </article>
        ))}
      </div>
      <PaymentModal
        isOpen={Boolean(retryPlan)}
        onClose={() => setRetryPlan('')}
        plan={retryPlan}
        amount={retryPlan === 'enterprise' ? 2999 : 999}
        onPaymentSuccess={async () => {
          await refreshUser();
          setNotice('Payment verified and plan updated.');
          await loadHistory();
        }}
      />
    </section>
  );
}
