import { useState } from 'react';
import { Link } from 'react-router-dom';
import { helpRequestsApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { SERVICES, SERVICE_LABELS, formatDate, formatTime, localDateString } from '../utils/format';

function NewRequestForm({ city, onCreated }) {
  const empty = {
    title: '',
    description: '',
    service: '',
    city: city || '',
    date: '',
    startTime: '10:00',
    endTime: '12:00',
    maxHourlyRate: '',
  };
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = { ...form };
      if (!payload.maxHourlyRate) delete payload.maxHourlyRate;
      await helpRequestsApi.create(payload);
      setForm(empty);
      setErrors({});
      setError('');
      onCreated();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setError(err.message);
    }
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      {error && <Alert type="error">{error}</Alert>}
      <FormField
        label="Short title"
        name="title"
        hint='For example "Ride to my eye appointment"'
        value={form.title}
        onChange={update}
        error={errors.title}
        required
      />
      <FormField
        label="What do you need help with?"
        name="description"
        as="textarea"
        value={form.description}
        onChange={update}
        error={errors.description}
        required
      />
      <FormField
        as="select"
        label="Type of help"
        name="service"
        value={form.service}
        onChange={update}
        error={errors.service}
        required
      >
        <option value="">– Choose –</option>
        {SERVICES.map((s) => (
          <option key={s} value={s}>
            {SERVICE_LABELS[s]}
          </option>
        ))}
      </FormField>
      <div className="form-row">
        <FormField
          label="City"
          name="city"
          value={form.city}
          onChange={update}
          error={errors.city}
          required
        />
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
      </div>
      <div className="form-row">
        <FormField
          label="From"
          name="startTime"
          type="time"
          value={form.startTime}
          onChange={update}
          error={errors.startTime}
          required
        />
        <FormField
          label="Until"
          name="endTime"
          type="time"
          value={form.endTime}
          onChange={update}
          error={errors.endTime}
          required
        />
        <FormField
          label="Max budget ($/hour)"
          name="maxHourlyRate"
          type="number"
          min="0"
          value={form.maxHourlyRate}
          onChange={update}
        />
      </div>
      <button type="submit" className="btn btn--primary">
        Post request
      </button>
    </form>
  );
}

/** Seniors: post + see their requests. Caregivers: browse open requests and propose. */
export default function HelpRequestsPage() {
  const { user } = useAuth();
  const isSenior = user.role === 'senior';
  useDocumentTitle(isSenior ? 'My help requests' : 'Help requests near you');
  const [service, setService] = useState('');
  const { data, loading, error, reload } = useApi(
    () => helpRequestsApi.list(isSenior ? {} : { service }),
    [isSenior, service],
  );
  const [message, setMessage] = useState('');

  return (
    <>
      <h1>{isSenior ? 'My help requests' : 'Help requests from seniors'}</h1>
      {message && <Alert type="success">{message}</Alert>}
      <div className="grid-2">
        {isSenior && (
          <section className="card" aria-labelledby="new-req">
            <h2 id="new-req">Ask for help</h2>
            <p className="muted">Caregivers will send you proposals. You choose who to accept.</p>
            <NewRequestForm
              city={user.city}
              onCreated={() => {
                setMessage('Your request was posted.');
                reload();
              }}
            />
          </section>
        )}
        <section className="card" aria-labelledby="req-list">
          <h2 id="req-list">{isSenior ? 'My requests' : 'Open requests'}</h2>
          {!isSenior && (
            <FormField
              as="select"
              label="Filter by type of help"
              value={service}
              onChange={(e) => setService(e.target.value)}
            >
              <option value="">All types</option>
              {SERVICES.map((s) => (
                <option key={s} value={s}>
                  {SERVICE_LABELS[s]}
                </option>
              ))}
            </FormField>
          )}
          {loading ? (
            <Loading />
          ) : error ? (
            <Alert type="error">{error.message}</Alert>
          ) : data.helpRequests.length ? (
            <ul className="list-plain">
              {data.helpRequests.map((r) => (
                <li key={r._id}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <Link to={`/help-requests/${r._id}`}>
                      <strong>{r.title}</strong>
                    </Link>
                    <StatusBadge status={r.status} />
                  </div>
                  <div>
                    {SERVICE_LABELS[r.service]} · {r.city} · {formatDate(r.date)},{' '}
                    {formatTime(r.startTime)} – {formatTime(r.endTime)}
                  </div>
                  {isSenior ? (
                    <div className="muted">{r.proposalCount} proposal(s)</div>
                  ) : (
                    <div className="muted">
                      Posted by {r.senior?.name}
                      {r.myProposalStatus && ` · Your proposal: ${r.myProposalStatus}`}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No requests yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
