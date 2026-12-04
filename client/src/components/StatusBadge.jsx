// Status shown as text + icon, not just a colour (WCAG 1.4.1 "Use of Color").
const ICONS = {
  pending: '⏳',
  accepted: '✔',
  declined: '✖',
  cancelled: '✖',
  completed: '★',
  open: '●',
  filled: '✔',
  closed: '✖',
  reviewed: '✔',
  dismissed: '✖',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`badge badge--${status}`}>
      <span aria-hidden="true">{ICONS[status]} </span>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
