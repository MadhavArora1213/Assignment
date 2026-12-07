const STATUSES = {
  pending: { glyph: '◔', label: 'Pending' },
  accepted: { glyph: '✓', label: 'Accepted' },
  rejected: { glyph: '✗', label: 'Rejected' },
};

/** Status chip — glyph + word, never colour alone. */
export function NominationStatusBadge({ status }) {
  const meta = STATUSES[status] ?? STATUSES.pending;
  return (
    <span className={`badge badge--${status}`}>
      <span aria-hidden="true">{meta.glyph}</span> {meta.label}
    </span>
  );
}

/** Active / inactive chip for award management. */
export function AwardStatusBadge({ isActive }) {
  return (
    <span className={`badge ${isActive ? 'badge--active' : 'badge--inactive'}`}>
      <span aria-hidden="true">{isActive ? '✓' : '—'}</span> {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}
