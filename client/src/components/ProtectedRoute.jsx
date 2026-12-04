import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Loading from './Loading';

/**
 * Wrap routes that need a login (and optionally a role).
 *   <Route element={<ProtectedRoute roles={['senior']} />}> ... </Route>
 * NOTE: this only improves the user experience. Real security is on the SERVER –
 * the API checks the token and role on every request.
 */
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loading label="Checking your login…" />;
  if (!user) {
    // Remember where they wanted to go, so we can send them back after login.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
