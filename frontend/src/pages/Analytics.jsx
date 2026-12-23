import { useEffect, useState } from 'react';
import { Activity, BarChart3, Coins, Sparkles } from 'lucide-react';
import { getUsageAnalytics } from '../services/analyticsService';

const emptyAnalytics = {
  totalGenerations: 0,
  totalTokens: 0,
  recentCount: 0,
  recentTokens: 0,
  daily: [],
  categories: [],
};

export default function Analytics() {
  const [analytics, setAnalytics] = useState(emptyAnalytics);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    getUsageAnalytics()
      .then((response) => {
        if (active) setAnalytics({ ...emptyAnalytics, ...response.data });
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load usage analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const daily = analytics.daily.slice(-14);
  const maxDaily = Math.max(1, ...daily.map((day) => day.count));

  return (
    <section className="analytics-page">
      <header className="analytics-header">
        <div>
          <span className="favorites-eyebrow"><BarChart3 size={16} /> YOUR ACTIVITY</span>
          <h2 className="section-title">Usage analytics</h2>
          <p className="muted">Track your content generations and token usage over the last 30 days.</p>
        </div>
        <span className="analytics-period"><Activity size={16} /> Last 30 days</span>
      </header>

      {error && <div className="favorites-message favorites-message-error" role="alert">{error}</div>}
      {!loading && analytics.usageAlert && (
        <div className="usage-alert" role="status">
          You have used {analytics.tokenUsagePercent}% of your token limit (alert set at {analytics.usageAlertThreshold}%).
        </div>
      )}
      {loading ? (
        <div className="card analytics-empty" role="status">Loading your analytics...</div>
      ) : (
        <>
          <div className="analytics-stats">
            <article className="card analytics-stat">
              <span><Sparkles size={18} /> All-time generations</span>
              <strong>{analytics.totalGenerations.toLocaleString()}</strong>
            </article>
            <article className="card analytics-stat">
              <span><Coins size={18} /> All-time tokens</span>
              <strong>{analytics.totalTokens.toLocaleString()}</strong>
            </article>
            <article className="card analytics-stat">
              <span><Activity size={18} /> Generations this month</span>
              <strong>{analytics.recentCount.toLocaleString()}</strong>
            </article>
            <article className="card analytics-stat">
              <span><Coins size={18} /> Tokens this month</span>
              <strong>{analytics.recentTokens.toLocaleString()}</strong>
            </article>
          </div>

          <div className="analytics-panels">
            <section className="card analytics-panel">
              <h3>Daily generations</h3>
              {daily.length === 0 ? (
                <p className="muted">No generations in the last 30 days yet.</p>
              ) : (
                <div className="analytics-chart" role="img" aria-label="Daily generations during the last 14 days">
                  {daily.map((day) => (
                    <div className="analytics-bar-column" key={day._id} title={`${day.count} generations, ${day.tokens} tokens`}>
                      <span className="analytics-bar-value">{day.count}</span>
                      <div className="analytics-bar" style={{ height: `${Math.max(6, (day.count / maxDaily) * 100)}%` }} />
                      <time dateTime={day._id}>{new Date(`${day._id}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card analytics-panel">
              <h3>Categories this month</h3>
              {analytics.categories.length === 0 ? (
                <p className="muted">Your category breakdown will appear after your first generation.</p>
              ) : (
                <div className="analytics-category-list">
                  {analytics.categories.map((category) => (
                    <div className="analytics-category" key={category._id || 'general'}>
                      <div>
                        <strong>{category._id || 'General'}</strong>
                        <span className="muted">{category.count} generations</span>
                      </div>
                      <span>{category.tokens.toLocaleString()} tokens</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
