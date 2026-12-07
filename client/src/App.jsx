import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AwardsPage from './pages/AwardsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import NominatePage from './pages/NominatePage.jsx';
import MyNominationsPage from './pages/MyNominationsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminNominationsPage from './pages/admin/AdminNominationsPage.jsx';
import AdminAwardsPage from './pages/admin/AdminAwardsPage.jsx';
import AdminAwardFormPage from './pages/admin/AdminAwardFormPage.jsx';
import AdminUsersPage from './pages/admin/AdminUsersPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public surface */}
      <Route path="/" element={<AwardsPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Customer surface (authenticated) */}
      <Route
        path="/nominate"
        element={
          <ProtectedRoute>
            <NominatePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-nominations"
        element={
          <ProtectedRoute>
            <MyNominationsPage />
          </ProtectedRoute>
        }
      />

      {/* Admin console */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="nominations" element={<AdminNominationsPage />} />
        <Route path="awards" element={<AdminAwardsPage />} />
        <Route path="awards/new" element={<AdminAwardFormPage mode="create" />} />
        <Route path="awards/:id/edit" element={<AdminAwardFormPage mode="edit" />} />
        <Route path="users" element={<AdminUsersPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
