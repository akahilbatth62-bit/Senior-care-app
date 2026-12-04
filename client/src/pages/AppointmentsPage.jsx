import { useState } from 'react';
import { healthApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSeniorContext } from '../hooks/useSeniorContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import HealthTabs from '../components/HealthTabs';
import Loading from '../components/Loading';
import { formatDateTime } from '../utils/format';

const emptyForm = { title: '', provider: '', dateTime: '', location: '', notes: '' };

export default function AppointmentsPage() {
  const { seniorId, isOwner, possessive, basePath } = useSeniorContext();
  useDocumentTitle(`${possessive} appointments`);
  const appts = useApi(() => healthApi.appointments(seniorId), [seniorId]);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      // datetime-local gives "2026-12-10T14:30" in local time; convert to a full ISO date.
      const payload = {
        ...form,
        dateTime: form.dateTime ? new Date(form.dateTime).toISOString() : '',
      };
      await healthApi.createAppointment(seniorId, payload);
      setForm(emptyForm);
      setErrors({});
      setMessage({ type: 'success', text: 'Appointment added.' });
      await appts.reload();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleDelete(a) {
    if (!window.confirm(`Delete the appointment "${a.title}"?`)) return;
    await healthApi.deleteAppointment(seniorId, a._id);
    await appts.reload();
  }

  if (appts.error) return <Alert type="error">{appts.error.message}</Alert>;
  const now = new Date();
  const all = appts.data?.appointments || [];
  const upcoming = all.filter((a) => new Date(a.dateTime) >= now);
  const past = all.filter((a) => new Date(a.dateTime) < now).reverse();

  const renderList = (items, emptyText) =>
    items.length ? (
      <ul className="list-plain">
        {items.map((a) => (
          <li key={a._id} className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <strong>{a.title}</strong>
              {a.provider && <span> with {a.provider}</span>}
              <div>{formatDateTime(a.dateTime)}</div>
              {a.location && (
                <div className="muted">
                  <span aria-hidden="true">📍</span> {a.location}
                </div>
              )}
              {a.notes && <div className="muted">Notes: {a.notes}</div>}
            </div>
            {isOwner && (
              <button type="button" className="btn btn--danger" onClick={() => handleDelete(a)}>
                Delete<span className="visually-hidden"> {a.title}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="empty">{emptyText}</p>
    );

  return (
    <>
      <h1>{possessive} appointments</h1>
      <HealthTabs basePath={basePath} />
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <div className="grid-2">
        <section className="card" aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">Upcoming</h2>
          {appts.loading ? <Loading /> : renderList(upcoming, 'No upcoming appointments.')}
        </section>
        {isOwner && (
          <section className="card" aria-labelledby="add-appt-title">
            <h2 id="add-appt-title">Add an appointment</h2>
            <form className="form" onSubmit={handleSubmit} noValidate>
              <FormField
                label="What is it for?"
                name="title"
                hint='For example "Family doctor check-up"'
                value={form.title}
                onChange={update}
                error={errors.title}
                required
              />
              <FormField
                label="Doctor or clinic"
                name="provider"
                value={form.provider}
                onChange={update}
              />
              <FormField
                label="Date and time"
                name="dateTime"
                type="datetime-local"
                value={form.dateTime}
                onChange={update}
                error={errors.dateTime}
                required
              />
              <FormField label="Location" name="location" value={form.location} onChange={update} />
              <FormField
                label="Notes"
                name="notes"
                as="textarea"
                value={form.notes}
                onChange={update}
              />
              <button type="submit" className="btn btn--primary">
                Add appointment
              </button>
            </form>
          </section>
        )}
      </div>
      <section className="card" aria-labelledby="past-title" style={{ marginTop: '1.5rem' }}>
        <h2 id="past-title">Past appointments</h2>
        {appts.loading ? <Loading /> : renderList(past, 'No past appointments.')}
      </section>
    </>
  );
}
