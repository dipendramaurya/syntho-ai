import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../components/dashboard/StatCard';
import UsageChart from '../components/dashboard/UsageChart';
import { useAuth } from '../context/AuthContext';
import { getGenerationHistory } from '../services/aiService';

export default function Dashboard() {
  const { user } = useAuth();
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await getGenerationHistory();
        setHistory(res.data || []);
      } catch (error) {
        console.error('Unable to load history', error);
      }
    };

    loadHistory();
  }, []);

  const used = user?.tokensUsed || 0;
  const limit = user?.tokenLimit || 5000;

  return (
    <div>
      <h2 className="section-title">Welcome back, {user?.username || 'creator'}.</h2>
      <p className="muted">Your AI studio is ready. Create polished content and track your plan usage here.</p>
      {limit > 0 && used / limit * 100 >= (user?.usageAlertThreshold || 80) && (
        <div className="usage-alert" role="status">
          You have used {Math.min(100, Math.round(used / limit * 100))}% of your token allowance. You can change this alert in Account settings.
        </div>
      )}

      <div className="stats-grid">
        <StatCard title="Plan" value={user?.subscriptionPlan || 'free'} subtitle="Flexible for solo creators" />
        <StatCard title="Tokens used" value={used} subtitle="Current month usage" />
        <StatCard title="Token limit" value={limit} subtitle="Higher limits available" />
      </div>

      <div className="stats-grid" style={{ marginTop: 16 }}>
        <UsageChart used={used} limit={limit} />
        <div className="card">
          <h3>Quick jump</h3>
          <div className="feature-grid">
            <Link to="/generator" className="list-item">
              <h4>Generate content</h4>
              <p>Start a new AI workflow</p>
            </Link>
            <Link to="/history" className="list-item">
              <h4>Review history</h4>
              <p>Open your recent generations</p>
            </Link>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Recent generations</h3>
        {history.length === 0 ? <p className="muted">No generations yet. Create your first one to see it here.</p> : (
          <div className="history-list">
            {history.slice(0, 4).map((item) => (
              <div key={item._id} className="list-item">
                <h4>{item.category || 'General'}</h4>
                <p>{item.prompt}</p>
                <p className="muted" style={{ marginTop: 8 }}>{item.content?.slice(0, 120)}...</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
