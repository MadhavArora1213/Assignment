import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/** N6 Newspaper masthead — the ceremonial programme header. */
export default function Masthead() {
  const { user, signOut } = useAuth();

  return (
    <header className="masthead">
      <p className="masthead__line">
        The <strong>2026</strong> Honours · IdiaOne Network
      </p>
      <h1 className="masthead__name">
        <Link to="/">
          OCAI <span className="amp">Awards</span>
        </Link>
      </h1>
      <nav className="masthead__nav" aria-label="Primary">
        <ul>
          <li>
            <NavLink to="/" end>
              Categories
            </NavLink>
          </li>
          {user ? (
            <>
              <li>
                <NavLink to="/nominate">Nominate</NavLink>
              </li>
              <li>
                <NavLink to="/my-nominations">My nominations</NavLink>
              </li>
              {user.role === 'admin' && (
                <li>
                  <NavLink to="/admin">Admin console</NavLink>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="btn btn--quiet"
                  onClick={signOut}
                >
                  Sign out
                </button>
              </li>
            </>
          ) : (
            <>
              <li>
                <NavLink to="/login">Sign in</NavLink>
              </li>
              <li>
                <NavLink to="/register">Register</NavLink>
              </li>
            </>
          )}
        </ul>
      </nav>
      <hr className="masthead__rule" aria-hidden="true" />
    </header>
  );
}
