import { useState } from 'react';
import { healthApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSeniorContext } from '../hooks/useSeniorContext';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import HealthTabs from '../components/HealthTabs';
import LineChart from '../components/LineChart';
import Loading from '../components/Loading';

const emptyForm = {
  systolic: '',
  diastolic: '',
  heartRate: '',
  bloodSugar: '',
  weight: '',
  notes: '',
};

export default function VitalsPage() {
  const { seniorId, possessive, basePath } = useSeniorContext();
  useDocumentTitle(`${possessive} vitals`);
  const vitals = useApi(() => healthApi.vitals(seniorId), [seniorId]);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null);
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    // Only send the boxes that were filled in.
    const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
    try {
      await healthApi.createVital(seniorId, payload);
      setForm(emptyForm);
      setErrors({});
      setMessage({ type: 'success', text: 'Reading saved.' });
      await vitals.reload();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    }
  }

  if (vitals.error) return <Alert type="error">{vitals.error.message}</Alert>;
  // Shape the data for the charts: one row per reading.
  const rows = (vitals.data?.vitals || []).map((v) => ({ ...v, id: v._id, date: v.recordedAt }));

  return (
    <>
      <h1>{possessive} vitals</h1>
      <HealthTabs basePath={basePath} />
      {message && <Alert type={message.type}>{message.text}</Alert>}

      <div className="grid-2">
        <section className="card" aria-labelledby="log-title">
          <h2 id="log-title">Log a new reading</h2>
          <p className="muted">Fill in only what you measured.</p>
          <form className="form" onSubmit={handleSubmit} noValidate>
            <fieldset>
              <legend>Blood pressure (mmHg)</legend>
              <div className="form-row">
                <FormField
                  label="Top number (systolic)"
                  name="systolic"
                  type="number"
                  inputMode="numeric"
                  value={form.systolic}
                  onChange={update}
                  error={errors.systolic}
                />
                <FormField
                  label="Bottom number (diastolic)"
                  name="diastolic"
                  type="number"
                  inputMode="numeric"
                  value={form.diastolic}
                  onChange={update}
                  error={errors.diastolic}
                />
              </div>
            </fieldset>
            <div className="form-row">
              <FormField
                label="Heart rate (beats per minute)"
                name="heartRate"
                type="number"
                inputMode="numeric"
                value={form.heartRate}
                onChange={update}
                error={errors.heartRate}
              />
              <FormField
                label="Blood sugar (mmol/L)"
                name="bloodSugar"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.bloodSugar}
                onChange={update}
                error={errors.bloodSugar}
              />
              <FormField
                label="Weight (kg)"
                name="weight"
                type="number"
                step="0.1"
                inputMode="decimal"
                value={form.weight}
                onChange={update}
                error={errors.weight}
              />
            </div>
            <FormField label="Notes" name="notes" value={form.notes} onChange={update} />
            <button type="submit" className="btn btn--primary">
              Save reading
            </button>
          </form>
        </section>

        <section className="card stack" aria-labelledby="trends-title">
          <h2 id="trends-title">Trends</h2>
          {vitals.loading ? (
            <Loading />
          ) : (
            <>
              <LineChart
                title="Blood pressure"
                unit="mmHg"
                data={rows}
                series={[
                  { key: 'systolic', label: 'Systolic (top)', color: '#0b4f8a' },
                  { key: 'diastolic', label: 'Diastolic (bottom)', color: '#a4161a' },
                ]}
              />
              <LineChart
                title="Heart rate"
                unit="bpm"
                data={rows}
                series={[{ key: 'heartRate', label: 'Heart rate', color: '#a4161a' }]}
              />
              <LineChart
                title="Blood sugar"
                unit="mmol/L"
                data={rows}
                series={[{ key: 'bloodSugar', label: 'Blood sugar', color: '#1d6b33' }]}
              />
              <LineChart
                title="Weight"
                unit="kg"
                data={rows}
                series={[{ key: 'weight', label: 'Weight', color: '#5b2a86' }]}
              />
            </>
          )}
        </section>
      </div>
    </>
  );
}
