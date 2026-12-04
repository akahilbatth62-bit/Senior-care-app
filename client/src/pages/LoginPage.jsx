import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import FormField from '../components/FormField';
import Alert from '../components/Alert';

export default function LoginPage() {
  useDocumentTitle('Log in');
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    // Quick checks in the browser for instant feedback (the server checks again).
    const next = {};
    if (!form.email.trim()) next.email = 'Please enter your email address';
    if (!form.password) next.password = 'Please enter your password';
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await login(form);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setFormError(err.message);
      setErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: '32rem', margin: '0 auto' }}>
      <h1>Log in</h1>
      <div className="card">
        {formError && <Alert type="error">{formError}</Alert>}
        <form className="form" onSubmit={handleSubmit} noValidate>
          <FormField
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={update}
            error={errors.email}
            required
          />
          <FormField
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={update}
            error={errors.password}
            required
          />
          <button type="submit" className="btn btn--primary btn--large" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        <p style={{ marginTop: '1rem' }}>
          New to CareConnect? <Link to="/register">Create an account</Link>
        </p>
      </div>
      <Alert type="info" title="Trying the demo?">
        Senior: margaret@careconnect.demo · Caregiver: priya@careconnect.demo · Admin:
        admin@careconnect.demo – password for all: <strong>CareDemo123</strong>
      </Alert>
    </div>
  );
}
