import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import client from '../api/client.js';
import Hero from '../components/Hero.jsx';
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

  const nominateHref = user
    ? '/nominate'
    : '/login?from=/nominate';

  return (
    <div className="page">
      <Hero />
      <main className="page-body">

        <section className="catalogue shell" id="categories" aria-labelledby="catalogue-title">
          <div className="catalogue-head">
            <div>
              <p className="eyebrow">The categories</p>
              <h2 id="catalogue-title" className="catalogue-head__title">
                Choose the <span className="text-mark">honour.</span>
              </h2>
              <p className="catalogue-head__sub">
                Every entry is reviewed by the programme committee. Search by name, or
                filter to the age group the nominee belongs to.
              </p>
            </div>
            {!loading && !loadError && (
              <span className="count-pill tnum" aria-live="polite">
                {total} categor{total === 1 ? 'y' : 'ies'} in view
              </span>
            )}
          </div>

          <div className="toolbar">
            <div className="toolbar__search">
              <svg
                aria-hidden="true"
                width="15"
                height="15"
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
            <div className="award-index" aria-busy="true" aria-label="Loading categories">
              {[0, 1, 2, 3, 4, 5].map((key) => (
                <div key={key} className="award-row">
                  <div className="award-row__link">
                    <span className="skeleton" style={{ height: '0.9rem', width: '1.5rem' }} />
                    <span style={{ display: 'grid', gap: '0.5rem' }}>
                      <span className="skeleton" style={{ height: '1.4rem', width: '60%' }} />
                      <span className="skeleton" style={{ height: '0.9rem', width: '85%' }} />
                    </span>
                    <span className="skeleton" style={{ height: '0.9rem', width: '5rem' }} />
                  </div>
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
            <div className="award-index">
              {awards.map((award, index) => {
                const href = user
                  ? `/nominate?award=${award._id}`
                  : `/login?from=/nominate?award=${award._id}`;

                return (
                  <article key={award._id} className="award-row">
                    <Link
                      className="award-row__link"
                      to={href}
                      aria-label={`Nominate for ${award.title}`}
                    >
                      <span className="award-row__index tnum" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="award-row__main">
                        <h3 className="award-row__title">{award.title}</h3>
                        <p className="award-row__desc">{award.description}</p>
                      </div>
                      <div className="award-row__aside">
                        <span className="award-row__ages">
                          {award.ageGroups.map((group) => (
                            <span key={group} className="tag">
                              Ages {group.replace('-', '–')}
                            </span>
                          ))}
                        </span>
                        <p className="award-row__eligibility">
                          <strong>Eligibility</strong>
                          {award.eligibilityCriteria}
                        </p>
                      </div>
                      <span className="award-row__arrow" aria-hidden="true">
                        ↗
                      </span>
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
