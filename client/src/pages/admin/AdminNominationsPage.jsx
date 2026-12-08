import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import client from '../../api/client.js';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { NominationStatusBadge } from '../../components/StatusBadge.jsx';
import { TextareaField } from '../../components/Field.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
];

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function AdminNominationsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const status = searchParams.get('status') ?? '';
  const search = searchParams.get('search') ?? '';
  const page = Number(searchParams.get('page') ?? '1');

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [searchDraft, setSearchDraft] = useState(search);

  // Review dialog state
  const dialogRef = useRef(null);
  const [selected, setSelected] = useState(null);
  const [decision, setDecision] = useState({ status: '', remarks: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await client.get('/admin/nominations', {
        params: {
          ...(status ? { status } : {}),
          ...(search ? { search } : {}),
          page,
          limit: 10,
        },
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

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

  const commitSearch = () => setParam('search', searchDraft.trim());

  const openReview = async (row) => {
    setDecision({ status: '', remarks: '' });
    setFieldErrors({});
    try {
      const res = await client.get(`/admin/nominations/${row._id}`);
      setSelected(res.data);
      dialogRef.current?.showModal();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const closeReview = () => dialogRef.current?.close();

  const submitDecision = async (event) => {
    event.preventDefault();
    if (!decision.status) {
      setFieldErrors({ status: 'Choose Accept or Reject before saving.' });
      return;
    }
    setBusy(true);
    setFieldErrors({});

    try {
      await client.patch(`/admin/nominations/${selected._id}/status`, decision);
      // Silent success — the refreshed table and status badge show the outcome.
      closeReview();
      await load();
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      else toast.error(err.message);
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="nominations-title">
      <div className="admin-head">
        <h1 id="nominations-title" className="admin-head__title">
          Nominations
        </h1>
      </div>

      <div className="toolbar">
        <div className="toolbar__search">
          <input
            className="input"
            type="search"
            placeholder="Search nominee, email, mobile or Nomination ID"
            aria-label="Search nominations"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            onBlur={commitSearch}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitSearch();
            }}
          />
        </div>
        <div className="toolbar__filters" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              className="chip"
              aria-pressed={status === filter.value}
              onClick={() => setParam('status', filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="table-wrap" aria-busy="true" aria-label="Loading nominations">
          <div style={{ padding: 'var(--space-md)', display: 'grid', gap: 'var(--space-sm)' }}>
            {[0, 1, 2, 3].map((key) => (
              <div key={key} className="skeleton" style={{ height: '1.4rem' }} />
            ))}
          </div>
        </div>
      ) : loadError ? (
        <EmptyState title="Nominations could not be loaded." hint={loadError} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No nominations match."
          hint={search || status ? 'Try clearing the search or status filter.' : 'Submissions will appear here as they arrive.'}
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nomination ID</th>
                <th>Category</th>
                <th>Nominee</th>
                <th>Submitted</th>
                <th>Status</th>
                <th style={{ textAlign: 'end' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id}>
                  <td className="mono tnum">{row.nominationId}</td>
                  <td className="table__title-cell">{row.award?.title ?? '—'}</td>
                  <td>
                    <div>{row.nomineeName}</div>
                    <small>{row.email}</small>
                  </td>
                  <td className="nowrap tnum">{formatDate(row.createdAt)}</td>
                  <td>
                    <NominationStatusBadge status={row.status} />
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="btn" onClick={() => openReview(row)}>
                        {row.status === 'pending' ? 'Review →' : 'View →'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={meta.page} pages={meta.pages} onChange={(next) => setParam('page', next === 1 ? '' : String(next))} />

      <dialog
        ref={dialogRef}
        className="dialog"
        aria-labelledby="review-dialog-title"
        onClick={(event) => event.target === dialogRef.current && closeReview()}
      >
        {selected && (
          <form className="dialog__inner" onSubmit={submitDecision} method="dialog">
            <div className="dialog__head">
              <div>
                <h3 id="review-dialog-title" style={{ fontSize: 'var(--text-md)' }}>
                  {selected.award?.title ?? 'Nomination'}
                </h3>
                <p className="mono tnum" style={{ margin: 0, color: 'var(--color-accent-deep)' }}>
                  {selected.nominationId}
                </p>
              </div>
              <button type="button" className="dialog__close" aria-label="Close review" onClick={closeReview}>
                ×
              </button>
            </div>

            <div className="ledger">
              <div className="ledger__row">
                <span className="ledger__key">Nominee</span>
                <span className="ledger__val">
                  {selected.nomineeName} · Ages {selected.ageGroup.replace('-', '–')} ·{' '}
                  {selected.nominationType === 'self' ? 'self-nominated' : 'nominated by another'}
                </span>
              </div>
              <div className="ledger__row">
                <span className="ledger__key">Contact</span>
                <span className="ledger__val">
                  {selected.email} · {selected.mobile}
                </span>
              </div>
              {selected.socialUrl && (
                <div className="ledger__row">
                  <span className="ledger__key">Profile</span>
                  <span className="ledger__val">
                    <a href={selected.socialUrl} target="_blank" rel="noreferrer">
                      {selected.socialUrl}
                    </a>
                  </span>
                </div>
              )}
              {selected.guardian && (
                <div className="ledger__row">
                  <span className="ledger__key">Guardian</span>
                  <span className="ledger__val">
                    {selected.guardian.name} ({selected.guardian.relation}) ·{' '}
                    {selected.guardian.mobile}
                    {selected.guardian.email ? ` · ${selected.guardian.email}` : ''}
                  </span>
                </div>
              )}
              <div className="ledger__row">
                <span className="ledger__key">Introduction</span>
                <span className="ledger__val">{selected.bio}</span>
              </div>
              {selected.status !== 'pending' && (
                <div className="ledger__row">
                  <span className="ledger__key">Decision</span>
                  <span className="ledger__val">
                    <NominationStatusBadge status={selected.status} />
                    {selected.remarks ? ` — “${selected.remarks}”` : ''}
                  </span>
                </div>
              )}
            </div>

            {selected.status === 'pending' ? (
              <div className="decision-form">
                <TextareaField
                  label="Admin remarks"
                  name="remarks"
                  required
                  hint="Required. The nominator sees this with the decision."
                  value={decision.remarks}
                  onChange={(event) =>
                    setDecision((current) => ({ ...current, remarks: event.target.value }))
                  }
                  error={fieldErrors.remarks}
                />
                <div className="row-actions">
                  <button
                    type="submit"
                    className="btn btn--danger"
                    onClick={() => setDecision((current) => ({ ...current, status: 'rejected' }))}
                    data-busy={busy}
                    disabled={busy}
                  >
                    Reject
                  </button>
                  <button
                    type="submit"
                    className="btn btn--primary"
                    onClick={() => setDecision((current) => ({ ...current, status: 'accepted' }))}
                    data-busy={busy}
                    disabled={busy}
                  >
                    {busy ? <span className="spinner" aria-hidden="true" /> : null}
                    {busy ? 'Saving…' : 'Accept'}
                  </button>
                </div>
                {fieldErrors.status && <p className="form-error">{fieldErrors.status}</p>}
              </div>
            ) : (
              <div className="row-actions">
                <button type="button" className="btn" onClick={closeReview}>
                  Close
                </button>
              </div>
            )}
          </form>
        )}
      </dialog>
    </section>
  );
}
