export default function Input({ label, id, as = 'input', ...props }) {
  return (
    <div className="input-group">
      {label && <label htmlFor={id}>{label}</label>}
      {as === 'textarea' ? <textarea id={id} {...props} /> : <input id={id} {...props} />}
    </div>
  );
}
