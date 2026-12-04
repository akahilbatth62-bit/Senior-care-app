import { Link } from 'react-router-dom';
import { StarRating } from './StarRating';
import { SERVICE_LABELS, formatMoney } from '../utils/format';
import styles from './CaregiverCard.module.css';

/** Summary card used in search results and "Top Caregivers". The whole card is one link target. */
export default function CaregiverCard({ caregiver }) {
  const p = caregiver.caregiver || {};
  return (
    <article className={`card ${styles.card}`}>
      <div className={styles.avatar} aria-hidden="true">
        {caregiver.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2)}
      </div>
      <h3 className={styles.name}>
        <Link to={`/caregivers/${caregiver._id}`} className={styles.link}>
          {caregiver.name}
        </Link>
      </h3>
      <p className={styles.meta}>
        <span aria-hidden="true">📍</span> {caregiver.city || 'City not set'} ·{' '}
        <strong>{formatMoney(p.hourlyRate)}/hour</strong> · {p.yearsExperience} yrs experience
      </p>
      <StarRating value={p.ratingAverage} count={p.ratingCount} />
      <ul className={styles.services} aria-label="Services offered">
        {(p.services || []).map((s) => (
          <li key={s} className="chip">
            {SERVICE_LABELS[s]}
          </li>
        ))}
      </ul>
    </article>
  );
}
