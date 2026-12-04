import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import MedicationsPage from './pages/MedicationsPage';
import AppointmentsPage from './pages/AppointmentsPage';
import VitalsPage from './pages/VitalsPage';
import CareTeamPage from './pages/CareTeamPage';
import CaregiverSearchPage from './pages/CaregiverSearchPage';
import CaregiverProfilePage from './pages/CaregiverProfilePage';
import SchedulePage from './pages/SchedulePage';
import HelpRequestsPage from './pages/HelpRequestsPage';
import HelpRequestDetailPage from './pages/HelpRequestDetailPage';
import ProfilePage from './pages/ProfilePage';
import ReportPage from './pages/ReportPage';
import NotFoundPage from './pages/NotFoundPage';

/*
 * Route map. Public pages are open to everyone; the rest sit inside <ProtectedRoute>,
 * optionally limited to a role. Health pages exist twice:
 *   /health/...                 -> the logged-in senior's own data
 *   /seniors/:seniorId/...      -> a caregiver viewing a senior who granted access
 */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="caregivers" element={<CaregiverSearchPage />} />
        <Route path="caregivers/:id" element={<CaregiverProfilePage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="report/:userId" element={<ReportPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={['senior', 'caregiver']} />}>
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="help-requests" element={<HelpRequestsPage />} />
          <Route path="help-requests/:id" element={<HelpRequestDetailPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={['senior']} />}>
          <Route path="health/medications" element={<MedicationsPage />} />
          <Route path="health/appointments" element={<AppointmentsPage />} />
          <Route path="health/vitals" element={<VitalsPage />} />
          <Route path="care-team" element={<CareTeamPage />} />
        </Route>

        <Route element={<ProtectedRoute roles={['caregiver']} />}>
          <Route path="seniors/:seniorId/medications" element={<MedicationsPage />} />
          <Route path="seniors/:seniorId/appointments" element={<AppointmentsPage />} />
          <Route path="seniors/:seniorId/vitals" element={<VitalsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
