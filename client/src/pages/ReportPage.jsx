import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { reportsApi, usersApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import EmergencyNotice from '../components/EmergencyNotice';
import FormField from '../components/FormField';
import Loading from '../components/Loading';
import { REPORT_REASONS } from '../utils/format';

export default function ReportPage() {
  useDocumentTitle('Report a user');
  const { userId } = useParams();
  const navigate = useNavigate();
  const target = useApi(() => usersApi.getPublic(userId), [userId]);
  const [form, setForm] = useState({ reason: '', details: '' });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);

  async function submit(e) {
    e.preventDefault();
    try {
      const res = await reportsApi.create({ reportedUserId: userId, ...form });
      setResult({ type: 'success', text: res.message });
      setErrors({});
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setResult({ type: 'error', text: err.message });
    }
  }

  if (target.loading) return <Loading />;
  if (target.error) return <Alert type="error">{target.error.message}</Alert>;

  return (
    <div style={{ maxWidth: '40rem' }}>
      <h1>Report {target.data.user.name}</h1>
      {/* The emergency notice comes FIRST so it is read before the form. */}
      <EmergencyNotice />
      {result && <Alert type={result.type}>{result.text}</Alert>}
      {result?.type === 'success' ? (
        <button type="button" className="btn btn--primary" onClick={() => navigate(-1)}>
          Go back
        </button>
      ) : (
        <form className="form card" onSubmit={submit} noValidate>
          <FormField
            as="select"
            label="Reason"
            name="reason"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            error={errors.reason}
            required
          >
            <option value="">– Choose a reason –</option>
            {Object.entries(REPORT_REASONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </FormField>
          <FormField
            as="textarea"
            label="What happened?"
            name="details"
            hint="Please include dates and times if you can (at least 10 characters)."
            value={form.details}
            onChange={(e) => setForm({ ...form, details: e.target.value })}
            error={errors.details}
            required
          />
          <button type="submit" className="btn btn--danger btn--large">
            Send report
          </button>
        </form>
      )}
    </div>
  );
}
