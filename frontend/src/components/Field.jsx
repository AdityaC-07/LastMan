export default function Field({ label, error, className = '', children, ...props }) {
  return <div className={`field ${className}`}><label htmlFor={props.id || props.name}>{label}</label>{children || <input className="input" {...props} id={props.id || props.name} />}{error && <span className="field-error">{error}</span>}</div>;
}
