import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import FormField from '../components/FormField';
import Alert from '../components/Alert';
import PasswordStrength from '../components/PasswordStrength';
import { validateRegistration } from '../utils/password';

export default function RegisterPage() {
  useDocumentTitle('Sign up');
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    role: '',
    name: '',
    email: '',
    city: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateRegistration(form);
    setErrors(found);
    setFormError(Object.keys(found).length ? 'Please fix the highlighted fields.' : '');
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      // eslint-disable-next-line no-unused-vars -- confirmPassword is only for the browser
      const { confirmPassword, ...payload } = form;
      await register(payload);
      // New users go straight to their profile to fill in the details.
      navigate('/profile', { replace: true, state: { welcome: true } });
    } catch (err) {
      setFormError(err.message);
      setErrors(err.fieldErrors || {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: '40rem', margin: '0 auto' }}>
      <h1>Create your account</h1>
      <div className="card">
        {formError && <Alert type="error">{formError}</Alert>}
        <form className="form" onSubmit={handleSubmit} noValidate>
          <fieldset aria-describedby={errors.role ? 'role-error' : undefined}>
            <legend>Who are you? (required)</legend>
            <div className="role-choice">
              <label>
                <input
                  type="radio"
                  name="role"
                  value="senior"
                  checked={form.role === 'senior'}
                  onChange={update}
                />
                <span>
                  <strong>I&apos;m a Senior</strong>
                  <span className="muted">Track my health and find help</span>
                </span>
              </label>
              <label>
                <input
                  type="radio"
                  name="role"
                  value="caregiver"
                  checked={form.role === 'caregiver'}
                  onChange={update}
                />
                <span>
                  <strong>I&apos;m a Caregiver</strong>
                  <span className="muted">Offer my services to seniors</span>
                </span>
              </label>
            </div>
            {errors.role && (
              <p id="role-error" className="field__error">
                <span aria-hidden="true">⚠️ </span>
                {errors.role}
              </p>
            )}
          </fieldset>

          <FormField
            label="Full name"
            name="name"
            autoComplete="name"
            value={form.name}
            onChange={update}
            error={errors.name}
            required
          />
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
            label="City"
            name="city"
            autoComplete="address-level2"
            hint="For example: Mississauga, Toronto, Brampton"
            value={form.city}
            onChange={update}
            error={errors.city}
          />
          <FormField
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={update}
            error={errors.password}
            aria-describedby="password-rules"
            required
          />
          <PasswordStrength password={form.password} id="password-rules" />
          <FormField
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={update}
            error={errors.confirmPassword}
            required
          />
          <button type="submit" className="btn btn--primary btn--large" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p style={{ marginTop: '1rem' }}>
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}
