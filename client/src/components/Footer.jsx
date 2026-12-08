import { Link } from 'react-router-dom';

/** Ft5 statement footer — one closing invitation, then the quiet record. */
export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="shell">
        <div className="foot-cta">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              The 2026 honours
            </p>
            <h2 className="foot-cta__title">
              Someone you know belongs in{' '}
              <span className="foot-cta__accent">this room.</span>
            </h2>
          </div>
          <div className="foot-cta__actions">
            <Link className="btn btn--primary" to="/nominate">
              Nominate someone <span aria-hidden="true">↗</span>
            </Link>
            <Link className="btn btn--quiet" to="/">
              Explore categories
            </Link>
          </div>
        </div>

        <div className="foot-grid">
          <div className="foot-brand">
            <p className="foot-brand__word">
              OCAI <span aria-hidden="true">✳</span>
            </p>
            <p className="foot-brand__note">
              Honours, set with care. A fictional awards programme for demonstration.
            </p>
          </div>

          <nav className="foot-col" aria-label="Footer">
            <p className="foot-col__title">Visit</p>
            <ul>
              <li>
                <Link to="/">Categories</Link>
              </li>
              <li>
                <Link to="/nominate">Nominate</Link>
              </li>
              <li>
                <Link to="/my-nominations">My nominations</Link>
              </li>
              <li>
                <Link to="/login">Sign in</Link>
              </li>
            </ul>
          </nav>

          <div className="foot-col">
            <p className="foot-col__title">Edition</p>
            <p>
              2026 · IdiaOne Network
              <br />
              Assessment build, December 2026
            </p>
          </div>
        </div>

        <div className="foot-base">
          <p>© 2026 OCAI Awards</p>
          <p>Open for nomination · reviewed with care</p>
        </div>
      </div>
    </footer>
  );
}
