import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bookingsApi, caregiversApi, careTeamApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import Loading from '../components/Loading';
import { StarRating } from '../components/StarRating';
import {
  DAY_NAMES,
  SERVICE_LABELS,
  formatDate,
  formatMoney,
  formatTime,
  localDateString,
} from '../utils/format';

function BookingForm({ caregiver, bookedSlots, onBooked }) {
  const p = caregiver.caregiver;
  const [form, setForm] = useState({
    service: p.services[0] || '',
    date: '',
    startTime: '10:00',
    endTime: '12:00',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Show which hours are open on the chosen day, and what's already booked.
  const day = form.date ? new Date(`${form.date}T00:00:00`).getDay() : null;
  const slots = day == null ? [] : p.availability.filter((s) => s.day === day);
  const taken = bookedSlots.filter((b) => b.date === form.date);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await bookingsApi.create({ caregiverId: caregiver._id, ...form });
      setMessage({
        type: 'success',
        text: `Request sent! ${caregiver.name} will accept or decline it. You can follow it on "My schedule".`,
      });
      setErrors({});
      onBooked();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <FormField
        as="select"
        label="Service"
        name="service"
        value={form.service}
        onChange={update}
        error={errors.service}
        required
      >
        {p.services.map((s) => (
          <option key={s} value={s}>
            {SERVICE_LABELS[s]}
          </option>
        ))}
      </FormField>
      <FormField
        label="Date"
        name="date"
        type="date"
        min={localDateString()}
        value={form.date}
        onChange={update}
        error={errors.date}
        required
      />
      {form.date && (
        <div aria-live="polite">
          {slots.length ? (
            <p>
              Available on {DAY_NAMES[day]}:{' '}
              <strong>
                {slots.map((s) => `${formatTime(s.start)} – ${formatTime(s.end)}`).join(', ')}
              </strong>
              {taken.length > 0 && (
                <>
                  <br />
                  Already booked:{' '}
                  {taken
                    .map((t) => `${formatTime(t.startTime)} – ${formatTime(t.endTime)}`)
                    .join(', ')}
                </>
              )}
            </p>
          ) : (
            <Alert type="warning">
              {caregiver.name} is not available on {DAY_NAMES[day]}s.
            </Alert>
          )}
        </div>
      )}
      <div className="form-row">
        <FormField
          label="Start time"
          name="startTime"
          type="time"
          value={form.startTime}
          onChange={update}
          error={errors.startTime}
          required
        />
        <FormField
          label="End time"
          name="endTime"
          type="time"
          value={form.endTime}
          onChange={update}
          error={errors.endTime}
          required
        />
      </div>
      <FormField
        label="Notes for the caregiver"
        name="notes"
        as="textarea"
        value={form.notes}
        onChange={update}
      />
      <button type="submit" className="btn btn--primary btn--large">
        Request booking
      </button>
    </form>
  );
}

export default function CaregiverProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => caregiversApi.get(id), [id]);
  const [shareMsg, setShareMsg] = useState(null);
  useDocumentTitle(data?.caregiver?.name || 'Caregiver');

  if (loading) return <Loading />;
  if (error) return <Alert type="error">{error.message}</Alert>;

  const { caregiver, reviews, bookedSlots } = data;
  const p = caregiver.caregiver;
  const byDay = DAY_NAMES.map((name, day) => ({
    name,
    slots: p.availability.filter((s) => s.day === day),
  }));

  async function share() {
    try {
      const res = await careTeamApi.grant(caregiver._id);
      setShareMsg({ type: 'success', text: res.message });
    } catch (err) {
      setShareMsg({ type: 'error', text: err.message });
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{caregiver.name}</h1>
          <p className="muted">
            <span aria-hidden="true">📍</span> {caregiver.city} · {formatMoney(p.hourlyRate)}/hour ·{' '}
            {p.yearsExperience} years of experience
          </p>
          <StarRating value={p.ratingAverage} count={p.ratingCount} />
        </div>
        {user && user._id !== caregiver._id && (
          <Link to={`/report/${caregiver._id}`} className="btn btn--danger">
            Report this user
          </Link>
        )}
      </div>

      <div className="grid-2">
        <div className="stack">
          <section className="card" aria-labelledby="about-title">
            <h2 id="about-title">About</h2>
            <p>{caregiver.bio || 'No bio yet.'}</p>
            <h3>Services</h3>
            <ul>
              {p.services.map((s) => (
                <li key={s}>{SERVICE_LABELS[s]}</li>
              ))}
            </ul>
            {p.certifications.length > 0 && (
              <>
                <h3>Certifications</h3>
                <ul>
                  {p.certifications.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
          <section className="card" aria-labelledby="avail-title">
            <h2 id="avail-title">Weekly availability</h2>
            <table>
              <caption className="visually-hidden">Weekly availability</caption>
              <tbody>
                {byDay.map((d) => (
                  <tr key={d.name}>
                    <th scope="row">{d.name}</th>
                    <td>
                      {d.slots.length ? (
                        d.slots
                          .map((s) => `${formatTime(s.start)} – ${formatTime(s.end)}`)
                          .join(', ')
                      ) : (
                        <span className="muted">Not available</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="book-title">
            <h2 id="book-title">Book {caregiver.name.split(' ')[0]}</h2>
            {user?.role === 'senior' ? (
              <BookingForm caregiver={caregiver} bookedSlots={bookedSlots} onBooked={reload} />
            ) : user ? (
              <p className="muted">Only seniors can book caregivers.</p>
            ) : (
              <p>
                <Link to="/login" state={{ from: `/caregivers/${caregiver._id}` }}>
                  Log in
                </Link>{' '}
                or <Link to="/register">create an account</Link> to book.
              </p>
            )}
          </section>
          {user?.role === 'senior' && (
            <section className="card" aria-labelledby="share-title">
              <h2 id="share-title">Share health information</h2>
              <p>Let {caregiver.name} see your medications, appointments and vitals.</p>
              {shareMsg && <Alert type={shareMsg.type}>{shareMsg.text}</Alert>}
              <button type="button" className="btn btn--secondary" onClick={share}>
                Share my health information
              </button>
            </section>
          )}
        </div>
      </div>

      <section className="card" aria-labelledby="reviews-title" style={{ marginTop: '1.5rem' }}>
        <h2 id="reviews-title">Reviews ({reviews.length})</h2>
        {reviews.length ? (
          <ul className="list-plain">
            {reviews.map((r) => (
              <li key={r._id}>
                <StarRating value={r.rating} />
                <p style={{ margin: '0.25rem 0' }}>{r.comment}</p>
                <p className="muted" style={{ margin: 0 }}>
                  {r.senior?.name} · {formatDate(r.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No reviews yet.</p>
        )}
      </section>
    </>
  );
}
