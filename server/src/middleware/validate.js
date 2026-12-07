import { validation } from '../utils/ApiError.js';
import { defineRequestQuery } from './sanitize.js';

/**
 * Zod validation middleware factory.
 * Usage: validate(schema)            → validates req.body
 *        validate(schema, 'query')   → validates req.query
 *
 * Renders Zod issues as { field: message } so the client can attach each
 * message to its input. Parsed data replaces the raw request property —
 * via defineProperty for `query`, which is getter-only in Express 5.
 */
const validate = (schema, target = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[target]);

  if (!result.success) {
    const fieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || '_';
      // First message per field wins — Zod short-circuits most overlaps anyway.
      if (!(key in fieldErrors)) {
        fieldErrors[key] = issue.message;
      }
    }
    next(validation(fieldErrors));
    return;
  }

  const parsed = result.data; // parsed, coerced, stripped of unknown keys
  if (target === 'query') {
    defineRequestQuery(req, parsed);
  } else {
    req[target] = parsed;
  }
  next();
};

export default validate;
