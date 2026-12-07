import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import client from '../api/client.js';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const AGE_GROUPS = ['8-17', '18-24', '25-40', '41+'];

/** The public catalogue — award categories straight from the database. */
export default function AwardsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const ageGroup = searchParams.get('ageGroup') ?? '';

  const [awards, setAwards] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [searchDraft, setSearchDraft] = useState(search);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    // Debounced fetch (250ms) — search-as-you-type without hammering the API.
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (ageGroup) params.set('ageGroup', ageGroup);
      params.set('limit', '50');

      client
        .get('/awards', { params })
        .then((res) => {
          if (cancelled) return;
          setAwards(res.data);
          setTotal(res.meta.total);
        })
        .catch((err) => {
          if (cancelled) return;
          setLoadError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, ageGroup]);

  const setSearch = (value) => {
    setSearchDraft(value);
    const next = new URLSearchParams(searchParams);
    if (value) next.set('search', value);
    else next.delete('search');
    setSearchParams(next, { replace: true });
  };

  const setFilter = (value) => {
    const next = new URLSearchParams(searchParams);
    if (ageGroup === value) next.delete('ageGroup');
    else next.set('ageGroup', value);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="page">
      <Masthead />
      <main className="page-body">
        <div className="shell">
          <div className="inventory-head">
            <div>
              <h2 className="inventory-head__title">The 2026 honours.</h2>
              <p className="inventory-head__sub">
                The award categories, open for nomination. Every entry is reviewed by the
                programme committee.
              </p>
            </div>
            {!loading && !loadError && (
              <span className="inventory-head__count tnum" aria-live="polite">
                {total} categor{total === 1 ? 'y' : 'ies'} shown
              </span>
            )}
          </div>

          <div className="toolbar">
            <div className="toolbar__search">
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                className="input"
                type="search"
                placeholder="Search the categories"
                aria-label="Search award categories"
                value={searchDraft}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="toolbar__filters" role="group" aria-label="Filter by age group">
              {AGE_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  className="chip tnum"
                  aria-pressed={ageGroup === group}
                  onClick={() => setFilter(group)}
                >
                  Ages {group.replace('-', '–')}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="award-grid" aria-busy="true" aria-label="Loading categories">
              {[0, 1, 2, 3, 4, 5].map((key) => (
                <div key={key} className="award-card">
                  <div className="skeleton" style={{ height: '1.4rem', width: '60%' }} />
                  <div className="skeleton" style={{ height: '3rem' }} />
                  <div className="skeleton" style={{ height: '1rem', width: '40%' }} />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <EmptyState title="The categories could not be loaded." hint={loadError} />
          ) : awards.length === 0 ? (
            <EmptyState
              title="No categories match."
              hint="Try a different search term or clear the age-group filter."
            />
          ) : (
            <div className="award-grid">
              {awards.map((award) => (
                <article key={award._id} className="award-card">
                  <div className="award-card__top">
                    <h3 className="award-card__title">{award.title}</h3>
                    <span className="award-card__ages">
                      {award.ageGroups.map((group) => group.replace('-', '–')).join(' · ')}
                    </span>
                  </div>
                  <p className="award-card__desc">{award.description}</p>
                  <p className="award-card__eligibility">
                    <strong>Eligibility</strong> — {award.eligibilityCriteria}
                  </p>
                  <Link
                    to={user ? `/nominate?award=${award._id}` : `/login?from=/nominate?award=${award._id}`}
                    className="btn award-card__cta"
                  >
                    Nominate now →
                  </Link>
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
