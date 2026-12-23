export default function Button({ children, variant = 'primary', className = '', ...props }) {
  const classes = `btn ${variant === 'secondary' ? 'btn-secondary' : 'btn-primary'} ${className}`.trim();

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
