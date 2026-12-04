import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { adminApi, bookingsApi, careTeamApi, healthApi, reportsApi } from '../api/endpoints';
import Loading from '../components/Loading';
import Alert from '../components/Alert';
import StatusBadge from '../components/StatusBadge';
import TodayMedications from '../components/TodayMedications';
import {
  SERVICE_LABELS,
  formatDate,
  formatDateTime,
  formatTime,
  localDateString,
} from '../utils/format';

/** Small list of upcoming bookings, shared by senior + caregiver dashboards. */
function UpcomingBookings({ bookings, viewerRole }) {
  if (!bookings.length) return <p className="empty">No upcoming visits.</p>;
  return (
    <ul className="list-plain">
      {bookings.slice(0, 4).map((b) => {
        const other = viewerRole === 'senior' ? b.caregiver : b.senior;
        return (
          <li key={b._id}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>{formatDate(b.date)}</strong>
              <StatusBadge status={b.status} />
            </div>
            <div>
              {formatTime(b.startTime)} – {formatTime(b.endTime)} · {SERVICE_LABELS[b.service]} with{' '}
              {other?.name}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function SeniorDashboard({ user }) {
  const today = localDateString();
  const doses = useApi(() => healthApi.todayDoses(user._id, today), [user._id, today]);
  const appts = useApi(() => healthApi.appointments(user._id, true), [user._id]);
  const vitals = useApi(() => healthApi.vitals(user._id), [user._id]);
  const bookings = useApi(() => bookingsApi.list('upcoming'), []);
  const latest = vitals.data?.vitals?.at(-1);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Good day, {user.name.split(' ')[0]}</h1>
          <p className="muted">Today is {formatDate(today)}.</p>
        </div>
        <Link to="/caregivers" className="btn btn--primary">
          Book a caregiver
        </Link>
      </div>

      <div className="grid-2">
        <section className="card" aria-labelledby="meds-title">
          <div className="card__header">
            <h2 id="meds-title">Today&apos;s medications</h2>
            <Link to="/health/medications">Manage</Link>
          </div>
          {doses.loading ? (
            <Loading />
          ) : doses.error ? (
            <Alert type="error">{doses.error.message}</Alert>
          ) : (
            <TodayMedications
              seniorId={user._id}
              date={today}
              doses={doses.data.doses}
              onChange={doses.reload}
            />
          )}
        </section>

        <div className="stack">
          <section className="card" aria-labelledby="appt-title">
            <div className="card__header">
              <h2 id="appt-title">Upcoming appointments</h2>
              <Link to="/health/appointments">See all</Link>
            </div>
            {appts.loading ? (
              <Loading />
            ) : appts.data?.appointments?.length ? (
              <ul className="list-plain">
                {appts.data.appointments.slice(0, 3).map((a) => (
                  <li key={a._id}>
                    <strong>{a.title}</strong>
                    <div>{formatDateTime(a.dateTime)}</div>
                    {a.location && <div className="muted">{a.location}</div>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty">No upcoming appointments.</p>
            )}
          </section>

          <section className="card" aria-labelledby="vitals-title">
            <div className="card__header">
              <h2 id="vitals-title">Latest vitals</h2>
              <Link to="/health/vitals">Log &amp; view trends</Link>
            </div>
            {latest ? (
              <dl className="row" style={{ gap: '1.5rem' }}>
                {latest.systolic && (
                  <div>
                    <dt className="muted">Blood pressure</dt>
                    <dd className="stat">
                      {latest.systolic}/{latest.diastolic}
                    </dd>
                  </div>
                )}
                {latest.heartRate && (
                  <div>
                    <dt className="muted">Heart rate</dt>
                    <dd className="stat">{latest.heartRate}</dd>
                  </div>
                )}
                {latest.bloodSugar && (
                  <div>
                    <dt className="muted">Blood sugar</dt>
                    <dd className="stat">{latest.bloodSugar}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="empty">No readings yet.</p>
            )}
          </section>
        </div>

        <section className="card" aria-labelledby="visits-title">
          <div className="card__header">
            <h2 id="visits-title">Upcoming caregiver visits</h2>
            <Link to="/schedule">My schedule</Link>
          </div>
          {bookings.loading ? (
            <Loading />
          ) : (
            <UpcomingBookings bookings={bookings.data?.bookings || []} viewerRole="senior" />
          )}
        </section>

        <section className="card" aria-labelledby="privacy-title">
          <h2 id="privacy-title">Your privacy</h2>
          <p>
            Your health information is visible only to you and the caregivers you choose. You can
            change this at any time.
          </p>
          <Link to="/care-team" className="btn btn--secondary">
            Manage who can see my health info
          </Link>
        </section>
      </div>
    </>
  );
}

function CaregiverDashboard({ user }) {
  const bookings = useApi(() => bookingsApi.list('upcoming'), []);
  const seniors = useApi(() => careTeamApi.mySeniors(), []);
  const pending = (bookings.data?.bookings || []).filter((b) => b.status === 'pending');
  const profileIncomplete =
    !user.caregiver?.services?.length || !user.caregiver?.availability?.length;

  return (
    <>
      <div className="page-header">
        <h1>Welcome, {user.name.split(' ')[0]}</h1>
        <Link to="/help-requests" className="btn btn--primary">
          Find help requests
        </Link>
      </div>
      {profileIncomplete && (
        <Alert type="warning" title="Complete your profile">
          Seniors can only book you once you add your services and weekly availability.{' '}
          <Link to="/profile">Update my profile</Link>
        </Alert>
      )}
      <div className="grid-2">
        <section className="card" aria-labelledby="pending-title">
          <div className="card__header">
            <h2 id="pending-title">Requests waiting for you ({pending.length})</h2>
            <Link to="/schedule">Respond</Link>
          </div>
          {bookings.loading ? (
            <Loading />
          ) : (
            <UpcomingBookings bookings={pending} viewerRole="caregiver" />
          )}
        </section>
        <section className="card" aria-labelledby="up-title">
          <div className="card__header">
            <h2 id="up-title">Upcoming visits</h2>
            <Link to="/schedule">My schedule</Link>
          </div>
          {bookings.loading ? (
            <Loading />
          ) : (
            <UpcomingBookings
              bookings={(bookings.data?.bookings || []).filter((b) => b.status === 'accepted')}
              viewerRole="caregiver"
            />
          )}
        </section>
        <section className="card" aria-labelledby="seniors-title">
          <h2 id="seniors-title">Seniors who shared their health info with you</h2>
          {seniors.loading ? (
            <Loading />
          ) : seniors.data?.seniors?.length ? (
            <ul className="list-plain">
              {seniors.data.seniors.map((s) => (
                <li key={s._id}>
                  <strong>{s.name}</strong> <span className="muted">· {s.city}</span>
                  <div className="row" style={{ marginTop: '0.5rem' }}>
                    <Link className="btn btn--secondary" to={`/seniors/${s._id}/medications`}>
                      Medications<span className="visually-hidden"> for {s.name}</span>
                    </Link>
                    <Link className="btn btn--secondary" to={`/seniors/${s._id}/appointments`}>
                      Appointments<span className="visually-hidden"> for {s.name}</span>
                    </Link>
                    <Link className="btn btn--secondary" to={`/seniors/${s._id}/vitals`}>
                      Vitals<span className="visually-hidden"> for {s.name}</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty">No senior has shared their health information with you yet.</p>
          )}
        </section>
      </div>
    </>
  );
}

function AdminDashboard() {
  const stats = useApi(() => adminApi.stats(), []);
  const reports = useApi(() => reportsApi.list(), []);

  async function setStatus(id, status) {
    await reportsApi.setStatus(id, status);
    await Promise.all([reports.reload(), stats.reload()]);
  }

  return (
    <>
      <h1>Admin – reports & activity</h1>
      {stats.data && (
        <dl className="grid" style={{ marginBottom: '2rem' }}>
          {[
            ['Seniors', stats.data.seniors],
            ['Caregivers', stats.data.caregivers],
            ['Bookings', stats.data.bookings],
            ['Open reports', stats.data.openReports],
          ].map(([label, n]) => (
            <div className="card" key={label}>
              <dt className="muted">{label}</dt>
              <dd className="stat" style={{ margin: 0 }}>
                {n}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <section className="card" aria-labelledby="reports-title">
        <h2 id="reports-title">User reports</h2>
        <p className="muted">
          Admins can moderate reports but cannot see anyone&apos;s health information.
        </p>
        {reports.loading ? (
          <Loading />
        ) : reports.data?.reports?.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Reported user</th>
                  <th scope="col">Reason & details</th>
                  <th scope="col">Reporter</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.data.reports.map((r) => (
                  <tr key={r._id}>
                    <td>{formatDate(r.createdAt)}</td>
                    <td>
                      {r.reportedUser?.name} ({r.reportedUser?.role})
                    </td>
                    <td>
                      <strong>{r.reason}</strong>
                      <div>{r.details}</div>
                    </td>
                    <td>{r.reporter?.name}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>
                      <div className="row">
                        {r.status !== 'reviewed' && (
                          <button
                            className="btn btn--secondary"
                            onClick={() => setStatus(r._id, 'reviewed')}
                          >
                            Mark reviewed
                          </button>
                        )}
                        {r.status !== 'dismissed' && (
                          <button
                            className="btn btn--danger"
                            onClick={() => setStatus(r._id, 'dismissed')}
                          >
                            Dismiss
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">No reports.</p>
        )}
      </section>
    </>
  );
}

export default function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  if (user.role === 'senior') return <SeniorDashboard user={user} />;
  if (user.role === 'caregiver') return <CaregiverDashboard user={user} />;
  return <AdminDashboard />;
}
