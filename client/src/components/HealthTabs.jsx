import { NavLink } from 'react-router-dom';

/** Secondary navigation between the three health pages. */
export default function HealthTabs({ basePath }) {
  const tabs = [
    ['medications', 'Medications'],
    ['appointments', 'Appointments'],
    ['vitals', 'Vitals'],
  ];
  return (
    <nav aria-label="Health sections" className="row" style={{ marginBottom: '1.5rem' }}>
      {tabs.map(([path, label]) => (
        <NavLink
          key={path}
          to={`${basePath}/${path}`}
          className={({ isActive }) => `btn ${isActive ? 'btn--primary' : 'btn--secondary'}`}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
