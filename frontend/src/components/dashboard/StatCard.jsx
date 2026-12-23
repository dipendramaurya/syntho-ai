export default function StatCard({ title, value, subtitle }) {
  return (
    <div className="card">
      <p className="muted">{title}</p>
      <h3>{value}</h3>
      <p className="muted">{subtitle}</p>
    </div>
  );
}
