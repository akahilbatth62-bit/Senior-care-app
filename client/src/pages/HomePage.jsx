import { Link } from 'react-router-dom';
import { caregiversApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CaregiverCard from '../components/CaregiverCard';
import Loading from '../components/Loading';

const FEATURES = [
  {
    icon: '💊',
    title: 'Never miss a dose',
    text: "See today's medications and tick them off with one big button.",
  },
  {
    icon: '📅',
    title: 'Appointments in one place',
    text: 'Keep doctor and clinic visits, addresses and notes together.',
  },
  {
    icon: '❤️',
    title: 'Track your health',
    text: 'Log blood pressure, heart rate, blood sugar and weight, and see simple trends.',
  },
  {
    icon: '🤝',
    title: 'Trusted caregivers',
    text: 'Find caregivers near you, read reviews and book a visit that fits your week.',
  },
];

export default function HomePage() {
  useDocumentTitle();
  const { user } = useAuth();
  const { data, loading } = useApi(() => caregiversApi.top(), []);

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <h1 id="hero-title">Care that fits your life</h1>
        <p>
          CareConnect helps seniors manage medications, appointments and vitals – and book trusted
          caregivers in Mississauga, Toronto and nearby.
        </p>
        <div className="row">
          {user ? (
            <Link to="/dashboard" className="btn btn--secondary btn--large">
              Go to my dashboard
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn btn--secondary btn--large">
                Create a free account
              </Link>
              <Link to="/caregivers" className="btn btn--secondary btn--large">
                Browse caregivers
              </Link>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="features-title" className="stack">
        <h2 id="features-title">What you can do</h2>
        <ul className="grid list-unstyled" style={{ listStyle: 'none', padding: 0 }}>
          {FEATURES.map((f) => (
            <li key={f.title} className="card">
              <p style={{ fontSize: '2rem', margin: 0 }} aria-hidden="true">
                {f.icon}
              </p>
              <h3>{f.title}</h3>
              <p className="muted">{f.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="top-title" className="stack" style={{ marginTop: '2.5rem' }}>
        <div className="page-header">
          <h2 id="top-title">Top caregivers</h2>
          <Link to="/caregivers">See all caregivers</Link>
        </div>
        {loading ? (
          <Loading label="Loading top caregivers…" />
        ) : data?.caregivers?.length ? (
          <div className="grid">
            {data.caregivers.map((c) => (
              <CaregiverCard key={c._id} caregiver={c} />
            ))}
          </div>
        ) : (
          <p className="empty">No rated caregivers yet.</p>
        )}
      </section>
    </>
  );
}
