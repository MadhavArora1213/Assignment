/**
 * Operator-injection guard — Express 5 compatible.
 *
 * `express-mongo-sanitize` (the usual choice) crashes on Express 5 because
 * `req.query` became a getter-only accessor. This module does the same job
 * natively: it walks request data and drops
 *   · keys beginning with "$"  (query operators: $gt, $where, …)
 *   · keys containing "."      (nested-path injection)
 *
 * Only plain JSON structures pass through here — Mongoose never receives
 * a $-prefixed key from client input.
 */
const clean = (value) => {
  if (Array.isArray(value)) return value.map(clean);
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      out[key] = clean(val);
    }
    return out;
  }
  return value;
};

/**
 * Replaces Express 5's getter-only `req.query` accessor with a new getter
 * returning the provided value. Used here and by the validation middleware
 * (which writes parsed queries back).
 */
export function defineRequestQuery(req, query) {
  Object.defineProperty(req, 'query', {
    get: () => query,
    configurable: true,
  });
}

export function mongoSanitize() {
  return (req, _res, next) => {
    if (req.body !== undefined && req.body !== null && typeof req.body === 'object') {
      req.body = clean(req.body);
    }
    if (req.params && typeof req.params === 'object') {
      for (const [key, val] of Object.entries(req.params)) {
        if (val !== null && typeof val === 'object') req.params[key] = clean(val);
      }
    }
    defineRequestQuery(req, clean(req.query ?? {}));
    next();
  };
}
