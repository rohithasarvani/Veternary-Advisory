export function PrimaryButton({ children, loading, className = '', disabled, ...rest }) {
  return (
    <button className={`btn btn-primary ${className}`} disabled={disabled || loading} {...rest}>
      {loading && <span className="spinner" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ children, loading, className = '', disabled, ...rest }) {
  return (
    <button className={`btn btn-secondary ${className}`} disabled={disabled || loading} {...rest}>
      {loading && <span className="spinner spinner-dark" />}
      {children}
    </button>
  );
}

export function DangerButton({ children, loading, className = '', disabled, ...rest }) {
  return (
    <button className={`btn btn-danger ${className}`} disabled={disabled || loading} {...rest}>
      {loading && <span className="spinner" />}
      {children}
    </button>
  );
}

export function TextButton({ children, className = '', ...rest }) {
  return (
    <button className={`btn btn-text ${className}`} {...rest}>
      {children}
    </button>
  );
}
