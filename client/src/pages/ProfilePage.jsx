import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { usersApi } from '../api/endpoints';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import { DAY_NAMES, SERVICES, SERVICE_LABELS } from '../utils/format';

const toList = (text) =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/** Build the form's initial values from the user object. */
function initialForm(user) {
  const s = user.senior || {};
  const c = user.caregiver || {};
  return {
    name: user.name,
    city: user.city || '',
    bio: user.bio || '',
    age: s.age || '',
    careNeeds: (s.careNeeds || []).join(', '),
    ecName: s.emergencyContact?.name || '',
    ecPhone: s.emergencyContact?.phone || '',
    ecRelationship: s.emergencyContact?.relationship || '',
    services: c.services || [],
    yearsExperience: c.yearsExperience ?? 0,
    certifications: (c.certifications || []).join(', '),
    hourlyRate: c.hourlyRate ?? 25,
    availability: c.availability || [],
  };
}

function AvailabilityEditor({ value, onChange, errors }) {
  const update = (i, field, v) =>
    onChange(
      value.map((slot, idx) =>
        idx === i ? { ...slot, [field]: field === 'day' ? Number(v) : v } : slot,
      ),
    );
  return (
    <fieldset>
      <legend>Weekly availability</legend>
      <p className="field__hint">Add one row for each block of time you can work.</p>
      {value.length === 0 && <p className="muted">No times added yet.</p>}
      {value.map((slot, i) => (
        <div key={i} className="form-row" style={{ alignItems: 'end', marginBottom: '0.75rem' }}>
          <FormField
            as="select"
            label={`Day (row ${i + 1})`}
            value={slot.day}
            onChange={(e) => update(i, 'day', e.target.value)}
          >
            {DAY_NAMES.map((d, idx) => (
              <option key={d} value={idx}>
                {d}
              </option>
            ))}
          </FormField>
          <FormField
            label={`From (row ${i + 1})`}
            type="time"
            value={slot.start}
            onChange={(e) => update(i, 'start', e.target.value)}
          />
          <FormField
            label={`Until (row ${i + 1})`}
            type="time"
            value={slot.end}
            onChange={(e) => update(i, 'end', e.target.value)}
            error={errors[`caregiver.availability.${i}`]}
          />
          <button
            type="button"
            className="btn btn--danger"
            onClick={() => onChange(value.filter((_, idx) => idx !== i))}
          >
            Remove<span className="visually-hidden"> row {i + 1}</span>
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn--secondary"
        onClick={() => onChange([...value, { day: 1, start: '09:00', end: '17:00' }])}
      >
        + Add time block
      </button>
    </fieldset>
  );
}

export default function ProfilePage() {
  useDocumentTitle('My profile');
  const { user, updateUser } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState(() => initialForm(user));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(
    location.state?.welcome
      ? {
          type: 'success',
          text: 'Welcome! Your account is ready. Tell us a little about yourself.',
        }
      : null,
  );
  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const isCaregiver = user.role === 'caregiver';

  function toggleService(s) {
    setForm((f) => ({
      ...f,
      services: f.services.includes(s) ? f.services.filter((x) => x !== s) : [...f.services, s],
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const base = { name: form.name, city: form.city, bio: form.bio };
    const payload = isCaregiver
      ? {
          ...base,
          caregiver: {
            services: form.services,
            yearsExperience: form.yearsExperience,
            certifications: toList(form.certifications),
            hourlyRate: form.hourlyRate,
            availability: form.availability,
          },
        }
      : user.role === 'senior'
        ? {
            ...base,
            senior: {
              ...(form.age ? { age: form.age } : {}),
              careNeeds: toList(form.careNeeds),
              emergencyContact: {
                name: form.ecName,
                phone: form.ecPhone,
                relationship: form.ecRelationship,
              },
            },
          }
        : base;
    try {
      const res = await usersApi.updateMe(payload);
      updateUser(res.user);
      setErrors({});
      setMessage({ type: 'success', text: 'Your profile was saved.' });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setMessage({ type: 'error', text: err.message });
    }
    window.scrollTo({ top: 0 });
  }

  return (
    <div style={{ maxWidth: '48rem' }}>
      <h1>My profile</h1>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <form className="form card" onSubmit={handleSubmit} noValidate>
        <p className="muted">
          Signed in as {user.email} ({user.role})
        </p>
        <div className="form-row">
          <FormField
            label="Full name"
            name="name"
            value={form.name}
            onChange={update}
            error={errors.name}
            required
          />
          <FormField
            label="City"
            name="city"
            value={form.city}
            onChange={update}
            error={errors.city}
          />
        </div>
        <FormField
          label="About me"
          name="bio"
          as="textarea"
          hint="A few sentences others will see on your profile."
          value={form.bio}
          onChange={update}
          error={errors.bio}
        />

        {user.role === 'senior' && (
          <>
            <FormField
              label="Age"
              name="age"
              type="number"
              min="50"
              max="120"
              value={form.age}
              onChange={update}
              error={errors['senior.age']}
            />
            <FormField
              label="Care needs"
              name="careNeeds"
              hint='Separate with commas, e.g. "Medication reminders, Rides to appointments"'
              value={form.careNeeds}
              onChange={update}
            />
            <fieldset>
              <legend>Emergency contact</legend>
              <div className="form-row">
                <FormField
                  label="Name"
                  name="ecName"
                  autoComplete="off"
                  value={form.ecName}
                  onChange={update}
                />
                <FormField
                  label="Phone"
                  name="ecPhone"
                  type="tel"
                  value={form.ecPhone}
                  onChange={update}
                  error={errors['senior.emergencyContact.phone']}
                />
                <FormField
                  label="Relationship"
                  name="ecRelationship"
                  hint="e.g. Son, Daughter, Friend"
                  value={form.ecRelationship}
                  onChange={update}
                />
              </div>
            </fieldset>
          </>
        )}

        {isCaregiver && (
          <>
            <fieldset>
              <legend>Services I offer</legend>
              <div className="checkbox-group">
                {SERVICES.map((s) => (
                  <label key={s} className="checkbox">
                    <input
                      type="checkbox"
                      checked={form.services.includes(s)}
                      onChange={() => toggleService(s)}
                    />
                    {SERVICE_LABELS[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="form-row">
              <FormField
                label="Hourly rate ($)"
                name="hourlyRate"
                type="number"
                min="15"
                value={form.hourlyRate}
                onChange={update}
                error={errors['caregiver.hourlyRate']}
              />
              <FormField
                label="Years of experience"
                name="yearsExperience"
                type="number"
                min="0"
                value={form.yearsExperience}
                onChange={update}
                error={errors['caregiver.yearsExperience']}
              />
            </div>
            <FormField
              label="Certifications"
              name="certifications"
              hint='Separate with commas, e.g. "PSW, First Aid & CPR"'
              value={form.certifications}
              onChange={update}
            />
            <AvailabilityEditor
              value={form.availability}
              onChange={(availability) => setForm({ ...form, availability })}
              errors={errors}
            />
          </>
        )}

        <button type="submit" className="btn btn--primary btn--large">
          Save profile
        </button>
      </form>
    </div>
  );
}
