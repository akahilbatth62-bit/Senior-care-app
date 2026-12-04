import { useState } from 'react';
import { healthApi } from '../api/endpoints';
import { formatTime } from '../utils/format';
import Alert from './Alert';
import styles from './TodayMedications.module.css';

/**
 * Today's medication checklist. Each dose has one big button:
 * "Mark as taken" / "Taken ✓ (undo)". aria-pressed tells screen readers the state,
 * and a polite live region announces what changed.
 */
export default function TodayMedications({ seniorId, date, doses, onChange }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');

  if (!doses.length) {
    return <p className="empty">No medications scheduled for today.</p>;
  }

  async function toggle(dose) {
    const key = `${dose.medicationId}-${dose.time}`;
    setBusy(key);
    setError('');
    try {
      const body = { date, time: dose.time };
      if (dose.taken) await healthApi.unmarkDose(seniorId, dose.medicationId, body);
      else await healthApi.markDose(seniorId, dose.medicationId, body);
      setAnnouncement(
        `${dose.name} at ${formatTime(dose.time)} marked as ${dose.taken ? 'not taken' : 'taken'}.`,
      );
      await onChange?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  const takenCount = doses.filter((d) => d.taken).length;

  return (
    <div>
      <p>
        <strong>
          {takenCount} of {doses.length}
        </strong>{' '}
        doses taken today.
      </p>
      {error && <Alert type="error">{error}</Alert>}
      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
      <ul className={styles.list}>
        {doses.map((d) => {
          const key = `${d.medicationId}-${d.time}`;
          return (
            <li key={key} className={`${styles.item} ${d.taken ? styles.taken : ''}`}>
              <div className={styles.time}>{formatTime(d.time)}</div>
              <div className={styles.info}>
                <strong>{d.name}</strong> – {d.dosage}
                {d.instructions && <div className="muted">{d.instructions}</div>}
              </div>
              <button
                type="button"
                className={`btn ${d.taken ? 'btn--success' : 'btn--primary'}`}
                aria-pressed={d.taken}
                disabled={busy === key}
                onClick={() => toggle(d)}
              >
                {d.taken ? (
                  <>
                    <span aria-hidden="true">✓</span> Taken
                    <span className="visually-hidden">
                      : {d.name} at {formatTime(d.time)}. Press to undo.
                    </span>
                  </>
                ) : (
                  <>
                    Mark as taken
                    <span className="visually-hidden">
                      : {d.name} at {formatTime(d.time)}
                    </span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
