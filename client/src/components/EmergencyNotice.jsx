/** Shown on the report page and in the footer: CareConnect is NOT an emergency service. */
export default function EmergencyNotice({ compact = false }) {
  return (
    <div className={`emergency ${compact ? 'emergency--compact' : ''}`} role="note">
      <span aria-hidden="true">🚨</span> <strong>In an emergency, call 911.</strong>
      {!compact && ' CareConnect is not monitored around the clock.'}
    </div>
  );
}
