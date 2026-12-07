import { Link } from 'react-router-dom';

/** Ft1 Mast-headed footer — one quiet band, no sitemap columns. */
export default function Footer() {
  return (
    <footer className="footer">
      <p className="footer__wordmark">OCAI Awards</p>
      <p className="footer__tagline">
        Honours, set with care. A fictional awards programme for demonstration.
      </p>
      <p className="footer__links">
        <Link to="/">Categories</Link> · <Link to="/my-nominations">My nominations</Link> ·
        Assessment build, December 2026
      </p>
    </footer>
  );
}
