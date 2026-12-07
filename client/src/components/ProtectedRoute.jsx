import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Route guard. Unauthenticated visitors are redirected to sign-in with a
 * return path; admins may be required with the `adminOnly` flag.
 */
export default function ProtectedRoute({ adminOnly = false, children }) {
  const { user, booting } = useAuth();
  const location = useLocation();

  if (booting) {
    return (
      <div className="page-body">
        <div className="shell" aria-busy="true" aria-label="Loading session">
          <div className="skeleton" style={{ height: '2.5rem', maxWidth: '18rem' }} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
