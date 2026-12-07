import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

/**
 * Admin console shell — N3 side rail register. Deliberately a different
 * vocabulary from the customer masthead: this is the programme's control
 * room, not its ceremony.
 */
export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="admin-layout">
      <aside className="rail">
        <div>
          <Link to="/admin" className="rail__wordmark">
            OCAI <span style={{ fontWeight: 300 }}>Admin</span>
          </Link>
          <p className="rail__issue">The 2026 Honours · Review desk</p>
        </div>

        <nav className="rail__nav" aria-label="Admin sections">
          <NavLink to="/admin" end>
            Dashboard
          </NavLink>
          <NavLink to="/admin/nominations">Nominations</NavLink>
          <NavLink to="/admin/awards">Award categories</NavLink>
          <NavLink to="/admin/users">Users</NavLink>
        </nav>

        <div className="rail__foot">
          <p className="rail__user">Signed in as {user?.name}</p>
          <Link to="/" className="rail__exit">
            ← Public site
          </Link>
          <button
            type="button"
            className="rail__exit"
            style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'start' }}
            onClick={handleSignOut}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
