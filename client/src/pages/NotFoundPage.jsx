import { Link } from 'react-router-dom';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';

export default function NotFoundPage() {
  return (
    <div className="page">
      <Masthead />
      <main className="page-body">
        <div className="shell">
          <section className="notfound" aria-labelledby="notfound-title">
            <span className="notfound__num" aria-hidden="true">
              404
            </span>
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              Error 404
            </p>
            <h1 id="notfound-title" className="notfound__title">
              This page does not exist.
            </h1>
            <p className="notfound__hint">
              The address may be mistyped, or the page was retired. The categories are a
              better place to start.
            </p>
            <div className="hero__actions">
              <Link className="btn btn--primary" to="/">
                Back to the categories <span aria-hidden="true">↗</span>
              </Link>
              <Link className="btn btn--quiet" to="/nominate">
                Nominate someone
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
