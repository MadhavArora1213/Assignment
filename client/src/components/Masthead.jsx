import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * N5 floating pill — the public site's only chrome. Brand left, route
 * links centre-right, session actions at the edge. Collapses to a sheet
 * under 62rem.
 */
export default function Masthead() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const closeMenu = () => setOpen(false);

  const handleSignOut = () => {
    closeMenu();
    signOut();
    navigate('/', { replace: true });
  };

  const initials = (user?.name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

  return (
    <header className="site-head">
      <div className="site-head__inner">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="OCAI Awards 2026 — home">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="M12 2.5c.5 4.4 2.6 6.5 7 7-4.4.5-6.5 2.6-7 7-.5-4.4-2.6-6.5-7-7 4.4-.5 6.5-2.6 7-7Z"
                fill="currentColor"
              />
              <path
                d="M18.5 15.5c.24 2 .98 2.76 3 3-2.02.24-2.76.98-3 3-.24-2.02-.98-2.76-3-3 2.02-.24 2.76-1 3-3Z"
                fill="currentColor"
                opacity="0.6"
              />
            </svg>
          </span>
          <span className="brand__word">OCAI</span>
          <span className="brand__meta" aria-hidden="true">
            Awards
            <br />
            2026
          </span>
        </Link>

        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((current) => !current)}
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>

        <nav
          className={`site-nav${open ? ' is-open' : ''}`}
          id="site-nav"
          aria-label="Primary"
        >
          <ul>
            <li>
              <NavLink to="/" end onClick={closeMenu}>
                Categories
              </NavLink>
            </li>
            {user ? (
              <>
                <li>
                  <NavLink to="/nominate" onClick={closeMenu}>
                    Nominate
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/my-nominations" onClick={closeMenu}>
                    My nominations
                  </NavLink>
                </li>
                {user.role === 'admin' && (
                  <li>
                    <NavLink to="/admin" onClick={closeMenu}>
                      Admin console
                    </NavLink>
                  </li>
                )}
              </>
            ) : null}
          </ul>

          <div className="site-nav__actions">
            {user ? (
              <>
                <span className="site-nav__user" title={`Signed in as ${user.name}`}>
                  <span className="user-avatar" aria-hidden="true">
                    {initials}
                  </span>
                  <span className="user-name">{user.name}</span>
                </span>
                <button type="button" className="btn btn--quiet btn--sm" onClick={handleSignOut}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <NavLink className="site-nav__signin" to="/login" onClick={closeMenu}>
                  Sign in
                </NavLink>
                <NavLink className="btn btn--primary btn--sm" to="/register" onClick={closeMenu}>
                  Register <span aria-hidden="true">↗</span>
                </NavLink>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
