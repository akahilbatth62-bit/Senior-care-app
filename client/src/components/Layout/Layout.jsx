import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import EmergencyNotice from '../EmergencyNotice';
import styles from './Layout.module.css';

const NAV = {
  guest: [
    { to: '/', label: 'Home', end: true },
    { to: '/caregivers', label: 'Find caregivers' },
  ],
  senior: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/health/medications', label: 'Medications' },
    { to: '/health/appointments', label: 'Appointments' },
    { to: '/health/vitals', label: 'Vitals' },
    { to: '/caregivers', label: 'Find caregivers' },
    { to: '/schedule', label: 'My schedule' },
    { to: '/help-requests', label: 'Help requests' },
  ],
  caregiver: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/schedule', label: 'My schedule' },
    { to: '/help-requests', label: 'Find work' },
    { to: '/caregivers', label: 'Caregivers' },
  ],
  admin: [
    { to: '/dashboard', label: 'Reports' },
    { to: '/caregivers', label: 'Caregivers' },
  ],
};

// Three text sizes. Stored on <html> so every rem-based size scales together.
const TEXT_SIZES = [
  { id: 'normal', label: 'A', name: 'Normal text' },
  { id: 'large', label: 'A+', name: 'Large text' },
  { id: 'xlarge', label: 'A++', name: 'Extra large text' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mainRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [textSize, setTextSize] = useState(() => localStorage.getItem('cc_text_size') || 'normal');

  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
    localStorage.setItem('cc_text_size', textSize);
  }, [textSize]);

  // Single-page apps don't reload on navigation, so screen-reader users wouldn't notice
  // the page changed. Moving focus to <main> on every route change fixes that.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    // preventScroll + scrollTo(0,0): start at the top like a normal page load.
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const links = NAV[user?.role || 'guest'];

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className={styles.shell}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className={styles.header}>
        <div className={`container ${styles.headerInner}`}>
          <Link to={user ? '/dashboard' : '/'} className={styles.brand}>
            <span aria-hidden="true">❤</span> CareConnect
          </Link>

          <div className={styles.textSize} role="group" aria-label="Text size">
            {TEXT_SIZES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={styles.textSizeBtn}
                aria-pressed={textSize === s.id}
                aria-label={s.name}
                onClick={() => setTextSize(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`btn btn--secondary ${styles.menuToggle}`}
            aria-expanded={menuOpen}
            aria-controls="main-nav"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>

        {/* Clicking any link inside the (mobile) menu closes it. */}
        <nav
          id="main-nav"
          aria-label="Main"
          className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}
          onClickCapture={(e) => e.target.closest('a') && setMenuOpen(false)}
        >
          <div className={`container ${styles.navInner}`}>
            <ul className={styles.navList}>
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    className={({ isActive }) =>
                      `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                    }
                  >
                    {l.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className={styles.account}>
              {user ? (
                <>
                  <NavLink to="/profile" className={styles.navLink}>
                    <span aria-hidden="true">👤</span> {user.name.split(' ')[0]}
                    <span className="visually-hidden"> – my profile</span>
                  </NavLink>
                  <button type="button" className="btn btn--secondary" onClick={handleLogout}>
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn--secondary">
                    Log in
                  </Link>
                  <Link to="/register" className="btn btn--primary">
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      </header>

      <main id="main-content" ref={mainRef} tabIndex={-1} className={`container ${styles.main}`}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div className="container">
          <EmergencyNotice compact />
          <p>
            CareConnect – a portfolio project. Health information is shared only with caregivers you
            choose.
          </p>
        </div>
      </footer>
    </div>
  );
}
