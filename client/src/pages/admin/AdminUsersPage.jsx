import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import client from '../../api/client.js';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { NominationStatusBadge } from '../../components/StatusBadge.jsx';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [searchDraft, setSearchDraft] = useState(search);

  // User detail dialog
  const dialogRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const [detailBusy, setDetailBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await client.get('/admin/users', {
        params: { ...(search ? { search } : {}), page, limit: 10 },
      });
      setUsers(res.data);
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

  const openDetail = async (user) => {
    setDetailBusy(true);
    setSelected({ user, nominations: null });
    dialogRef.current?.showModal();
    try {
      const res = await client.get(`/admin/users/${user._id}`);
      setSelected(res.data);
    } catch {
      dialogRef.current?.close();
    } finally {
      setDetailBusy(false);
    }
  };

  const closeDetail = () => dialogRef.current?.close();

  return (
    <section aria-labelledby="users-title">
      <div className="admin-head">
        <h2 id="users-title" className="admin-head__title">
          Registered users
        </h2>
      </div>

      <div className="toolbar">
        <div className="toolbar__search">
          <input
            className="input"
            type="search"
            placeholder="Search by name or email"
            aria-label="Search users"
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
        <div className="table-wrap" aria-busy="true" aria-label="Loading users">
          <div style={{ padding: 'var(--space-md)', display: 'grid', gap: 'var(--space-sm)' }}>
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="skeleton" style={{ height: '1.4rem' }} />
            ))}
          </div>
        </div>
      ) : loadError ? (
        <EmptyState title="Users could not be loaded." hint={loadError} />
      ) : users.length === 0 ? (
        <EmptyState
          title="No users match."
          hint="Registrations will appear here as people create accounts."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Nominations</th>
                <th>Registered</th>
                <th style={{ textAlign: 'end' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id}>
                  <td className="table__title-cell">{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`badge ${user.role === 'admin' ? 'badge--pending' : 'badge--inactive'}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="tnum">{user.nominationCount}</td>
                  <td className="nowrap tnum">{formatDate(user.createdAt)}</td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="btn" onClick={() => openDetail(user)}>
                        View →
                      </button>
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

      <dialog
        ref={dialogRef}
        className="dialog"
        onClick={(event) => event.target === dialogRef.current && closeDetail()}
      >
        {selected && (
          <div className="dialog__inner">
            <div className="dialog__head">
              <div>
                <h3 style={{ fontSize: 'var(--text-md)' }}>{selected.user.name}</h3>
                <p style={{ margin: 0, color: 'var(--color-neutral)', fontSize: 'var(--text-sm)' }}>
                  {selected.user.email} · joined {formatDate(selected.user.createdAt)}
                </p>
              </div>
              <button type="button" className="dialog__close" aria-label="Close detail" onClick={closeDetail}>
                ×
              </button>
            </div>

            <div className="ledger">
              <div className="ledger__row">
                <span className="ledger__key">Role</span>
                <span className="ledger__val">{selected.user.role}</span>
              </div>
              <div className="ledger__row">
                <span className="ledger__key">Nominations</span>
                <span className="ledger__val tnum">
                  {detailBusy
                    ? 'Loading…'
                    : (selected.nominations ?? []).map((nomination) => (
                        <span
                          key={nomination._id}
                          style={{ display: 'grid', gap: 'var(--space-3xs)', paddingBlock: 'var(--space-2xs)' }}
                        >
                          <strong>{nomination.award?.title ?? 'A removed category'}</strong>
                          <span>
                            <span className="mono tnum">{nomination.nominationId}</span> ·{' '}
                            {nomination.nomineeName}
                          </span>
                          <NominationStatusBadge status={nomination.status} />
                        </span>
                      ))}
                  </span>
              </div>
            </div>

            <div className="row-actions">
              <button type="button" className="btn" onClick={closeDetail}>
                Close
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
