import { useState } from 'react';
import { healthApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSeniorContext } from '../hooks/useSeniorContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import HealthTabs from '../components/HealthTabs';
import Loading from '../components/Loading';
import TodayMedications from '../components/TodayMedications';
import { formatDate, formatTime, localDateString } from '../utils/format';

const emptyForm = () => ({
  name: '',
  dosage: '',
  times: '08:00',
  startDate: localDateString(),
  endDate: '',
  instructions: '',
});

export default function MedicationsPage() {
  const { seniorId, isOwner, possessive, basePath } = useSeniorContext();
  useDocumentTitle(`${possessive} medications`);
  const today = localDateString();
  const meds = useApi(() => healthApi.medications(seniorId), [seniorId]);
  const doses = useApi(() => healthApi.todayDoses(seniorId, today), [seniorId, today]);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage(null);
    try {
      await healthApi.createMedication(seniorId, {
        ...form,
        // "08:00, 20:00" -> ["08:00", "20:00"]
        times: form.times
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setForm(emptyForm());
      setErrors({});
      setMessage({ type: 'success', text: `${form.name} was added.` });
      await Promise.all([meds.reload(), doses.reload()]);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function handleDelete(med) {
    // A confirm step prevents accidental deletion (easy to mis-tap on a tablet).
    if (!window.confirm(`Delete ${med.name}? This cannot be undone.`)) return;
    await healthApi.deleteMedication(seniorId, med._id);
    setMessage({ type: 'success', text: `${med.name} was deleted.` });
    await Promise.all([meds.reload(), doses.reload()]);
  }

  if (meds.error) return <Alert type="error">{meds.error.message}</Alert>;

  return (
    <>
      <h1>{possessive} medications</h1>
      <HealthTabs basePath={basePath} />
      {message && <Alert type={message.type}>{message.text}</Alert>}

      <div className="grid-2">
        <section className="card" aria-labelledby="today-title">
          <h2 id="today-title">Today – {formatDate(today)}</h2>
          {doses.loading ? (
            <Loading />
          ) : (
            <TodayMedications
              seniorId={seniorId}
              date={today}
              doses={doses.data?.doses || []}
              onChange={doses.reload}
            />
          )}
        </section>

        {isOwner && (
          <section className="card" aria-labelledby="add-title">
            <h2 id="add-title">Add a medication</h2>
            <form className="form" onSubmit={handleSubmit} noValidate>
              <FormField
                label="Medication name"
                name="name"
                value={form.name}
                onChange={update}
                error={errors.name}
                required
              />
              <FormField
                label="Dosage"
                name="dosage"
                hint='For example "10 mg tablet"'
                value={form.dosage}
                onChange={update}
                error={errors.dosage}
                required
              />
              <FormField
                label="Times of day"
                name="times"
                hint='24-hour times separated by commas, for example "08:00, 20:00"'
                value={form.times}
                onChange={update}
                error={errors.times || errors['times.0']}
                required
              />
              <div className="form-row">
                <FormField
                  label="Start date"
                  name="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={update}
                  error={errors.startDate}
                  required
                />
                <FormField
                  label="End date"
                  name="endDate"
                  type="date"
                  hint="Leave empty if ongoing"
                  value={form.endDate}
                  onChange={update}
                  error={errors.endDate}
                />
              </div>
              <FormField
                label="Instructions"
                name="instructions"
                hint='For example "Take with food"'
                value={form.instructions}
                onChange={update}
              />
              <button type="submit" className="btn btn--primary">
                Add medication
              </button>
            </form>
          </section>
        )}
      </div>

      <section className="card" aria-labelledby="all-title" style={{ marginTop: '1.5rem' }}>
        <h2 id="all-title">All medications</h2>
        {meds.loading ? (
          <Loading />
        ) : meds.data.medications.length ? (
          <ul className="list-plain">
            {meds.data.medications.map((m) => (
              <li key={m._id} className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{m.name}</strong> – {m.dosage}
                  <div>Times: {m.times.map(formatTime).join(', ')}</div>
                  <div className="muted">
                    From {formatDate(m.startDate)}
                    {m.endDate ? ` until ${formatDate(m.endDate)}` : ' (ongoing)'}
                    {m.instructions && ` · ${m.instructions}`}
                  </div>
                </div>
                {isOwner && (
                  <button type="button" className="btn btn--danger" onClick={() => handleDelete(m)}>
                    Delete<span className="visually-hidden"> {m.name}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No medications yet.</p>
        )}
      </section>
    </>
  );
}
