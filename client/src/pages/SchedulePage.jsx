import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi, reviewsApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { StarInput } from '../components/StarRating';
import {
  SERVICE_LABELS,
  formatDate,
  formatMoney,
  formatTime,
  localDateString,
} from '../utils/format';

function ReviewForm({ booking, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!rating) return setError('Please choose a star rating.');
    try {
      await reviewsApi.create({ bookingId: booking._id, rating, comment });
      onDone('Thank you for your review!');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="form" onSubmit={submit} style={{ marginTop: '1rem' }}>
      {error && <Alert type="error">{error}</Alert>}
      <StarInput
        value={rating}
        onChange={setRating}
        name={`rating-${booking._id}`}
        legend={`Rate ${booking.caregiver.name}`}
      />
      <FormField
        label="Comment (optional)"
        as="textarea"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <button type="submit" className="btn btn--primary">
        Submit review
      </button>
    </form>
  );
}

/** "My schedule": upcoming + past bookings, with the actions each role may take. */
export default function SchedulePage() {
  useDocumentTitle('My schedule');
  const { user } = useAuth();
  const [scope, setScope] = useState('upcoming');
  const { data, loading, error, reload } = useApi(() => bookingsApi.list(scope), [scope]);
  const [message, setMessage] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const isSenior = user.role === 'senior';
  const today = localDateString();

  async function setStatus(b, status, confirmText) {
    if (confirmText && !window.confirm(confirmText)) return;
    try {
      await bookingsApi.setStatus(b._id, status);
      setMessage({ type: 'success', text: `Booking ${status}.` });
      await reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  function actions(b) {
    const btns = [];
    if (!isSenior && b.status === 'pending') {
      btns.push(
        <button key="a" className="btn btn--success" onClick={() => setStatus(b, 'accepted')}>
          Accept
        </button>,
        <button key="d" className="btn btn--danger" onClick={() => setStatus(b, 'declined')}>
          Decline
        </button>,
      );
    }
    if (!isSenior && b.status === 'accepted' && b.date <= today) {
      btns.push(
        <button key="c" className="btn btn--primary" onClick={() => setStatus(b, 'completed')}>
          Mark as completed
        </button>,
      );
    }
    // Same rules as the server: seniors cancel pending/accepted; caregivers decline pending
    // requests and can only cancel bookings they already accepted.
    if (b.status === 'accepted' || (isSenior && b.status === 'pending')) {
      btns.push(
        <button
          key="x"
          className="btn btn--danger"
          onClick={() => setStatus(b, 'cancelled', 'Cancel this booking?')}
        >
          Cancel booking
        </button>,
      );
    }
    if (isSenior && b.status === 'completed' && !b.reviewed && reviewing !== b._id) {
      btns.push(
        <button key="r" className="btn btn--secondary" onClick={() => setReviewing(b._id)}>
          Leave a review
        </button>,
      );
    }
    return btns;
  }

  return (
    <>
      <h1>My schedule</h1>
      <div
        className="row"
        role="group"
        aria-label="Which bookings to show"
        style={{ marginBottom: '1.5rem' }}
      >
        {[
          ['upcoming', 'Upcoming'],
          ['past', 'Past'],
          ['all', 'All'],
        ].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`btn ${scope === value ? 'btn--primary' : 'btn--secondary'}`}
            aria-pressed={scope === value}
            onClick={() => setScope(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      {loading ? (
        <Loading />
      ) : error ? (
        <Alert type="error">{error.message}</Alert>
      ) : data.bookings.length ? (
        <div className="card">
          <ul className="list-plain">
            {data.bookings.map((b) => {
              const other = isSenior ? b.caregiver : b.senior;
              const hours =
                (Number(b.endTime.slice(0, 2)) * 60 +
                  Number(b.endTime.slice(3)) -
                  (Number(b.startTime.slice(0, 2)) * 60 + Number(b.startTime.slice(3)))) /
                60;
              return (
                <li key={b._id}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <h2 style={{ fontSize: '1.2rem', margin: 0 }}>
                      {formatDate(b.date)}, {formatTime(b.startTime)} – {formatTime(b.endTime)}
                    </h2>
                    <StatusBadge status={b.status} />
                  </div>
                  <p style={{ margin: '0.25rem 0' }}>
                    {SERVICE_LABELS[b.service]} {isSenior ? 'with' : 'for'}{' '}
                    {isSenior ? (
                      <Link to={`/caregivers/${other._id}`}>{other.name}</Link>
                    ) : (
                      other.name
                    )}
                    {other.city && <span className="muted"> ({other.city})</span>} ·{' '}
                    {formatMoney(b.hourlyRate)}/h · est. {formatMoney(b.hourlyRate * hours)}
                  </p>
                  {b.notes && <p className="muted">Notes: {b.notes}</p>}
                  {b.reviewed && <p className="muted">✓ You reviewed this visit.</p>}
                  <div className="row">{actions(b)}</div>
                  {reviewing === b._id && (
                    <ReviewForm
                      booking={b}
                      onDone={async (text) => {
                        setReviewing(null);
                        setMessage({ type: 'success', text });
                        await reload();
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="empty">
          No bookings here. {isSenior && <Link to="/caregivers">Find a caregiver to book</Link>}
        </p>
      )}
    </>
  );
}
