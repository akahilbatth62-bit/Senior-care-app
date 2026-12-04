import { useState } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi, careTeamApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import FormField from '../components/FormField';
import Loading from '../components/Loading';

/**
 * The senior decides which caregivers may see their health information.
 * They can choose from caregivers they have booked before, and remove anyone at any time.
 */
export default function CareTeamPage() {
  useDocumentTitle('Who can see my health information');
  const team = useApi(() => careTeamApi.list(), []);
  const bookings = useApi(() => bookingsApi.list('all'), []);
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState(null);

  const teamIds = new Set((team.data?.careTeam || []).map((c) => c._id));
  // Caregivers the senior has worked with, minus those already on the team.
  const candidates = [
    ...new Map(
      (bookings.data?.bookings || [])
        .filter((b) => b.caregiver && !teamIds.has(b.caregiver._id))
        .map((b) => [b.caregiver._id, b.caregiver]),
    ).values(),
  ];

  async function grant(e) {
    e.preventDefault();
    if (!selected) return setMessage({ type: 'error', text: 'Please choose a caregiver first.' });
    try {
      const res = await careTeamApi.grant(selected);
      setMessage({ type: 'success', text: res.message });
      setSelected('');
      await team.reload();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  async function revoke(c) {
    if (!window.confirm(`Stop sharing your health information with ${c.name}?`)) return;
    await careTeamApi.revoke(c._id);
    setMessage({ type: 'success', text: `${c.name} can no longer see your health information.` });
    await team.reload();
  }

  return (
    <>
      <h1>Who can see my health information</h1>
      <p>
        Only <strong>you</strong> and the caregivers listed here can see your medications,
        appointments and vitals. Caregivers on this list can mark doses as taken and log vitals, but
        cannot delete anything.
      </p>
      {message && <Alert type={message.type}>{message.text}</Alert>}
      <div className="grid-2">
        <section className="card" aria-labelledby="team-title">
          <h2 id="team-title">My care team</h2>
          {team.loading ? (
            <Loading />
          ) : team.data?.careTeam?.length ? (
            <ul className="list-plain">
              {team.data.careTeam.map((c) => (
                <li key={c._id} className="row" style={{ justifyContent: 'space-between' }}>
                  <span>
                    <Link to={`/caregivers/${c._id}`}>{c.name}</Link>{' '}
                    <span className="muted">· {c.city}</span>
                  </span>
                  <button type="button" className="btn btn--danger" onClick={() => revoke(c)}>
                    Remove access<span className="visually-hidden"> for {c.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">You are not sharing your health information with anyone.</p>
          )}
        </section>
        <section className="card" aria-labelledby="add-team-title">
          <h2 id="add-team-title">Share with a caregiver</h2>
          {candidates.length ? (
            <form className="form" onSubmit={grant}>
              <FormField
                as="select"
                label="Caregiver you have booked"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                <option value="">– Choose a caregiver –</option>
                {candidates.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </FormField>
              <button type="submit" className="btn btn--primary">
                Share my health information
              </button>
            </form>
          ) : (
            <p className="muted">
              You can also share from any caregiver&apos;s profile page.{' '}
              <Link to="/caregivers">Find caregivers</Link>
            </p>
          )}
        </section>
      </div>
    </>
  );
}
