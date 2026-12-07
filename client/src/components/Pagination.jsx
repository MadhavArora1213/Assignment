/**
 * Server-side pagination — compact page window around the current page.
 */
export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  const windowStart = Math.max(1, Math.min(page - 2, pages - 4));
  const windowEnd = Math.min(pages, windowStart + 4);
  const numbers = [];
  for (let i = windowStart; i <= windowEnd; i += 1) numbers.push(i);

  return (
    <nav className="pager" aria-label="Pages">
      <span className="tnum">
        Page {page} of {pages}
      </span>
      <span className="pager__pages">
        <button
          type="button"
          className="pager__btn"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
        >
          ←
        </button>
        {windowStart > 1 && <span className="pager__btn" aria-hidden="true">…</span>}
        {numbers.map((number) => (
          <button
            key={number}
            type="button"
            className="pager__btn tnum"
            aria-current={number === page}
            onClick={() => onChange(number)}
          >
            {number}
          </button>
        ))}
        {windowEnd < pages && <span className="pager__btn" aria-hidden="true">…</span>}
        <button
          type="button"
          className="pager__btn"
          onClick={() => onChange(page + 1)}
          disabled={page >= pages}
        >
          →
        </button>
      </span>
    </nav>
  );
}
