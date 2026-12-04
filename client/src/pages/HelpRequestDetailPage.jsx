import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { helpRequestsApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { StarRating } from '../components/StarRating';
import { SERVICE_LABELS, formatDate, formatMoney, formatTime } from '../utils/format';

export default function HelpRequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, loading, error, reload } = useApi(() => helpRequestsApi.get(id), [id]);
  const [form, setForm] = useState({ message: '', hourlyRate: user.caregiver?.hourlyRate || 25 });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  useDocumentTitle(data?.helpRequest?.title || 'Help request');

  if (loading) return <Loading />;
  if (error) return <Alert type="error">{error.message}</Alert>;
  const { helpRequest: r, proposals } = data;
  const isOwner = r.senior._id === user._id;

  async function propose(e) {
    e.preventDefault();
    try {
      await helpRequestsApi.propose(r._id, form);
      setMessage({ type: 'success', text: 'Your proposal was sent.' });
      setErrors({});
      await reload();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function decide(p, status) {
    try {
      await helpRequestsApi.decide(r._id, p._id, status);
      setMessage({
        type: 'success',
        text:
          status === 'accepted'
            ? `You accepted ${p.caregiver.name}. The visit is now on your schedule.`
            : 'Proposal declined.',
      });
      await reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function close() {
    if (!window.confirm('Close this request? Pending proposals will be declined.')) return;
    await helpRequestsApi.close(r._id);
    await reload();
  }

  return (
    <>
      <p>
        <Link to="/help-requests">← Back to help requests</Link>
      </p>
      <div className="page-header">
        <div>
          <h1>{r.title}</h1>
          <p className="muted">
            {SERVICE_LABELS[r.service]} · {r.city} · {formatDate(r.date)}, {formatTime(r.startTime)}{' '}
            – {formatTime(r.endTime)}
            {r.maxHourlyRate ? ` · up to ${formatMoney(r.maxHourlyRate)}/h` : ''}
          </p>
        </div>
        <StatusBadge status={r.status} />
      </div>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <p>{r.description}</p>
        <p className="muted">Posted by {r.senior.name}</p>
        {isOwner && r.status === 'open' && (
          <button type="button" className="btn btn--danger" onClick={close}>
            Close request
          </button>
        )}
      </div>

      {isOwner ? (
        <section className="card" aria-labelledby="props-title">
          <h2 id="props-title">Proposals ({proposals.length})</h2>
          {proposals.length ? (
            <ul className="list-plain">
              {proposals.map((p) => (
                <li key={p._id}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span>
                      <Link to={`/caregivers/${p.caregiver._id}`}>
                        <strong>{p.caregiver.name}</strong>
                      </Link>{' '}
                      · {formatMoney(p.hourlyRate)}/h
                    </span>
                    <StatusBadge status={p.status} />
                  </div>
                  <StarRating
                    value={p.caregiver.caregiver?.ratingAverage || 0}
                    count={p.caregiver.caregiver?.ratingCount || 0}
                  />
                  <p>{p.message}</p>
                  {p.status === 'pending' && r.status === 'open' && (
                    <div className="row">
                      <button className="btn btn--success" onClick={() => decide(p, 'accepted')}>
                        Accept<span className="visually-hidden"> {p.caregiver.name}</span>
                      </button>
                      <button className="btn btn--danger" onClick={() => decide(p, 'declined')}>
                        Decline<span className="visually-hidden"> {p.caregiver.name}</span>
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No proposals yet. Caregivers will see your request.</p>
          )}
        </section>
      ) : user.role === 'caregiver' ? (
        <section className="card" aria-labelledby="propose-title">
          <h2 id="propose-title">Your proposal</h2>
          {proposals.length ? (
            <p>
              You proposed {formatMoney(proposals[0].hourlyRate)}/h – status:{' '}
              <StatusBadge status={proposals[0].status} />
            </p>
          ) : r.status === 'open' ? (
            <form className="form" onSubmit={propose} noValidate>
              <FormField
                label="Message to the senior"
                as="textarea"
                name="message"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                error={errors.message}
                required
              />
              <FormField
                label="Your rate ($/hour)"
                type="number"
                min="15"
                name="hourlyRate"
                value={form.hourlyRate}
                onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                error={errors.hourlyRate}
                required
              />
              <button type="submit" className="btn btn--primary">
                Send proposal
              </button>
            </form>
          ) : (
            <p className="muted">This request is no longer open.</p>
          )}
        </section>
      ) : null}
    </>
  );
}
