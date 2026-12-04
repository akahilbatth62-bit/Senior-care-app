import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../ProtectedRoute';
import { AuthContext } from '../../context/authContextObject';

function renderAt(path, user, roles) {
  return render(
    <AuthContext.Provider value={{ user, loading: false }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<h1>Login page</h1>} />
          <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
          <Route element={<ProtectedRoute roles={roles} />}>
            <Route path="/secret" element={<h1>Secret page</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  test('redirects guests to the login page', () => {
    renderAt('/secret', null);
    expect(screen.getByRole('heading', { name: 'Login page' })).toBeInTheDocument();
  });

  test('shows the page to a logged-in user', () => {
    renderAt('/secret', { name: 'Margaret', role: 'senior' });
    expect(screen.getByRole('heading', { name: 'Secret page' })).toBeInTheDocument();
  });

  test('sends users with the wrong role to their dashboard', () => {
    renderAt('/secret', { name: 'Priya', role: 'caregiver' }, ['senior']);
    expect(screen.getByRole('heading', { name: 'Dashboard page' })).toBeInTheDocument();
  });
});
