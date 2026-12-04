/**
 * Message box. Errors use role="alert" (announced immediately by screen readers);
 * success/info use role="status" (announced politely). Icons + words, never colour alone.
 */
const ICONS = { error: '⚠️', success: '✅', info: 'ℹ️', warning: '⚠️' };

export default function Alert({ type = 'info', title, children }) {
  if (!children && !title) return null;
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="alert__icon" aria-hidden="true">
        {ICONS[type]}
      </span>
      <div>
        {title && <strong className="alert__title">{title}</strong>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
