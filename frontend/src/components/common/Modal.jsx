export default function Modal({ open, title, children, onClose }) {
  if (!open) return null;

  return (
    <div className="overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(2, 6, 23, 0.7)', display: 'grid', placeItems: 'center', zIndex: 50 }}>
      <div className="card" style={{ width: 'min(520px, 90vw)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>{title}</h3>
          <button className="btn btn-secondary btn-small" onClick={onClose}>Close</button>
        </div>
        <div style={{ marginTop: 16 }}>{children}</div>
      </div>
    </div>
  );
}
