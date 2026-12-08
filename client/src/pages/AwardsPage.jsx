import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import client from '../api/client.js';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const AGE_GROUPS = ['8-17', '18-24', '25-40', '41+'];
const VALUES = ['Craft', 'Community', 'Courage', 'Curiosity', 'Culture', 'Care'];

/** Hand-built rotating award seal — the hero's one ornament. */
function AwardSeal() {
  return (
    <div className="seal" aria-hidden="true">
      <svg className="seal__svg" viewBox="0 0 220 220" fill="none">
        <defs>
          <path
            id="seal-ring"
            d="M110,110 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"
          />
        </defs>
        <g className="seal__spin">
          <text className="seal__text">
            <textPath href="#seal-ring" startOffset="0%">
              OCAI Awards 2026 ·
            </textPath>
            <textPath href="#seal-ring" startOffset="50%">
              Nominations open ·
            </textPath>
          </text>
        </g>
        <circle
          cx="110"
          cy="110"
          r="54"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <path
          className="seal__star"
          d="M110 66c2.4 18.6 11.4 27.6 30 30-18.6 2.4-27.6 11.4-30 30-2.4-18.6-11.4-27.6-30-30 18.6-2.4 27.6-11.4 30-30Z"
        />
        <path
          className="seal__star"
          d="M110 143c1.2 9.4 5.7 13.9 15 15-9.3 1.2-13.8 5.7-15 15-1.2-9.3-5.7-13.8-15-15 9.3-1.1 13.8-5.6 15-15Z"
          opacity="0.6"
        />
      </svg>
    </div>
  );
}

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
      <Masthead />
      <main className="page-body">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__ticker" aria-hidden="true">
            {[0, 1].map((copy) => (
              <p className="hero__ticker-track" key={copy}>
                {Array.from({ length: 2 }).flatMap((_, rep) =>
                  [
                    'Nominations open',
                    'The 2026 honours',
                    ...VALUES.map((word) => word.toUpperCase()),
                  ].map((item, i) => (
                    <span key={`${rep}-${i}`}>
                      {item} <i>✳</i>
                    </span>
                  ))
                )}
              </p>
            ))}
          </div>

          <div className="shell hero__inner">
            <div className="hero__copy">
              <p className="eyebrow">
                <span className="eyebrow__dot" aria-hidden="true" />
                2026 edition · nominations open
              </p>

              <h1 id="hero-title" className="hero__title">
                The 2026
                <br />
                <span className="hero__title-accent">honours.</span>
              </h1>

              <div className="hero__support">
                <p>
                  A programme for the people building, teaching, and changing the culture
                  around them. Browse the categories, then put a name forward for the room.
                </p>
                <div className="hero__actions">
                  <a className="btn btn--primary" href="#categories">
                    Explore categories <span aria-hidden="true">↓</span>
                  </a>
                  <Link className="btn btn--quiet" to={nominateHref}>
                    Nominate someone <span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </div>

              <ul className="hero__facts" aria-label="Programme facts">
                <li>
                  <span className="hero__fact-value tnum">04</span>
                  <span className="hero__fact-label">Age groups</span>
                </li>
                <li>
                  <span className="hero__fact-value tnum">02</span>
                  <span className="hero__fact-label">Nominations per account</span>
                </li>
                <li>
                  <span className="hero__fact-value tnum">2026</span>
                  <span className="hero__fact-label">Edition</span>
                </li>
              </ul>
            </div>

            <div className="hero__aside">
              <AwardSeal />
              <p className="hero__aside-note">
                Every entry is read by the programme committee.
              </p>
            </div>
          </div>
        </section>

        <div className="values-band" aria-hidden="true">
          <div className="shell values-band__inner">
            {VALUES.map((word) => (
              <span key={word}>
                {word}
                <i aria-hidden="true">✳</i>
              </span>
            ))}
          </div>
        </div>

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
