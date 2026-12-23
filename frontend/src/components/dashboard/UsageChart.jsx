export default function UsageChart({ used, limit }) {
  const percent = Math.min(100, Math.round((used / limit) * 100));
  const bars = [45, 68, 54, 78, 60, 90];

  return (
    <div className="card">
      <h3>Usage rhythm</h3>
      <p className="muted">You have used {used} of {limit} tokens this month.</p>
      <div className="bar-chart">
        {bars.map((height, index) => (
          <div key={index} className="bar" style={{ height: `${height}%`, opacity: index === 5 ? 1 : 0.8 }} />
        ))}
      </div>
      <div className="metric">
        <span>{percent}% used</span>
        <strong>{limit - used} left</strong>
      </div>
    </div>
  );
}
