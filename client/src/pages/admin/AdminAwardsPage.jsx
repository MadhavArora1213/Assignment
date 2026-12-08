import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import client from '../../api/client.js';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { AwardStatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function AdminAwardsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [awards, setAwards] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [searchDraft, setSearchDraft] = useState(search);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await client.get('/admin/awards', {
        params: { ...(search ? { search } : {}), page, limit: 10 },
      });
      setAwards(res.data);
      setMeta(res.meta);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next, { replace: true });
  };

  /** Optimistic activation toggle with rollback on failure. */
  const toggleActive = async (award) => {
    const next = !award.isActive;
    setAwards((current) =>
      current.map((row) => (row._id === award._id ? { ...row, isActive: next } : row)),
    );
    try {
      await client.patch(`/admin/awards/${award._id}`, { isActive: next });
    } catch (err) {
      setAwards((current) =>
        current.map((row) => (row._id === award._id ? { ...row, isActive: !next } : row)),
      );
      toast.error(`Could not ${next ? 'activate' : 'deactivate'} “${award.title}”. ${err.message}`);
    }
  };

  return (
    <section aria-labelledby="awards-title">
      <div className="admin-head">
        <h1 id="awards-title" className="admin-head__title">
          Award categories
        </h1>
        <div className="admin-head__actions">
          <Link to="/admin/awards/new" className="btn btn--primary">
            Create category
          </Link>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar__search">
          <input
            className="input"
            type="search"
            placeholder="Search title, description or eligibility"
            aria-label="Search award categories"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            onBlur={() => setParam('search', searchDraft.trim())}
            onKeyDown={(event) => {
              if (event.key === 'Enter') setParam('search', searchDraft.trim());
            }}
          />
        </div>
      </div>

      {loading ? (
        <div className="table-wrap" aria-busy="true" aria-label="Loading categories">
          <div style={{ padding: 'var(--space-md)', display: 'grid', gap: 'var(--space-sm)' }}>
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="skeleton" style={{ height: '1.4rem' }} />
            ))}
          </div>
        </div>
      ) : loadError ? (
        <EmptyState title="Categories could not be loaded." hint={loadError} />
      ) : awards.length === 0 ? (
        <EmptyState
          title="No categories match."
          hint="Create the first category for the 2026 programme."
          action={
            <Link to="/admin/awards/new" className="btn btn--primary">
              Create category
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Age groups</th>
                <th>Status</th>
                <th style={{ textAlign: 'end' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {awards.map((award) => (
                <tr key={award._id}>
                  <td>
                    <div className="table__title-cell">{award.title}</div>
                    <small>{award.eligibilityCriteria.slice(0, 90)}…</small>
                  </td>
                  <td className="nowrap tnum">
                    {award.ageGroups.map((group) => group.replace('-', '–')).join(' · ')}
                  </td>
                  <td>
                    <AwardStatusBadge isActive={award.isActive} />
                  </td>
                  <td>
                    <div className="row-actions">
                      <label className="switch" aria-label={`Toggle ${award.title} active`}>
                        <input
                          type="checkbox"
                          checked={award.isActive}
                          onChange={() => toggleActive(award)}
                        />
                      </label>
                      <Link className="btn" to={`/admin/awards/${award._id}/edit`}>
                        Edit →
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={meta.page}
        pages={meta.pages}
        onChange={(next) => setParam('page', next === 1 ? '' : String(next))}
      />
    </section>
  );
}
