import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client.js';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { NominationStatusBadge } from '../components/StatusBadge.jsx';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export default function MyNominationsPage() {
  const [nominations, setNominations] = useState([]);
  const [usage, setUsage] = useState({ remaining: 2, categories: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    client
      .get('/nominations/me')
      .then((res) => {
        if (cancelled) return;
        setNominations(res.data);
        setUsage(res.meta.usage);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="page">
      <Masthead />
      <main className="page-body">
        <div className="shell">
          <div className="inventory-head">
            <div>
              <p className="eyebrow">Your account</p>
              <h1 className="inventory-head__title">My nominations</h1>
              <p className="inventory-head__sub">
                Every submission, with its Nomination ID and where it stands with the committee.
              </p>
            </div>
            {usage.remaining > 0 && (
              <Link to="/nominate" className="btn btn--primary">
                Nominate now →
              </Link>
            )}
          </div>

          {loading ? (
            <div className="nomination-ledger" aria-busy="true" aria-label="Loading nominations">
              {[0, 1].map((key) => (
                <div key={key} className="nomination-row">
                  <div className="skeleton" style={{ height: '1.2rem', width: '10rem' }} />
                  <div className="skeleton" style={{ height: '1.2rem', width: '40%' }} />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <EmptyState title="Your nominations could not be loaded." hint={loadError} />
          ) : nominations.length === 0 ? (
            <EmptyState
              title="No nominations yet."
              hint="When you submit an entry, it appears here with its tracking ID and status."
              action={
                <Link to="/nominate" className="btn btn--primary">
                  Nominate now →
                </Link>
              }
            />
          ) : (
            <div className="nomination-ledger">
              {nominations.map((nomination) => (
                <article key={nomination._id} className="nomination-row">
                  <div>
                    <p className="nomination-row__id tnum">{nomination.nominationId}</p>
                    <p className="nomination-row__meta">
                      <span>Submitted {formatDate(nomination.createdAt)}</span>
                    </p>
                  </div>
                  <div>
                    <h3 className="nomination-row__title">
                      {nomination.award?.title ?? 'A removed category'}
                    </h3>
                    <p className="nomination-row__meta">
                      <span>{nomination.nomineeName}</span>
                      <span>Ages {nomination.ageGroup.replace('-', '–')}</span>
                      <span>{nomination.email}</span>
                      {nomination.guardian && (
                        <span>
                          Guardian: {nomination.guardian.name} ({nomination.guardian.relation})
                        </span>
                      )}
                    </p>
                    {nomination.remarks && (
                      <p className="nomination-row__remark">
                        <strong>Committee remarks:</strong> {nomination.remarks}
                      </p>
                    )}
                  </div>
                  <div className="nomination-row__status">
                    <NominationStatusBadge status={nomination.status} />
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
