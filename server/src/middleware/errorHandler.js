import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';
import { isProduction } from '../config/env.js';

/** Uniform JSON error envelope for every failure in the app. */
export const errorHandler = (err, _req, res, _next) => {
  // Duplicate-key races the service checks could theoretically miss.
  if (err instanceof mongoose.Error && err.name === 'MongoServerError' && err.code === 11000) {
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'field';
    const friendly =
      field === 'user'
        ? 'You have already nominated in this category.'
        : 'That record already exists.';
    return res.status(409).json({
      success: false,
      error: {
        code:
          field === 'user'
            ? 'DUPLICATE_NOMINATION'
            : field === 'email'
              ? 'EMAIL_IN_USE'
              : 'DUPLICATE_KEY',
        message: friendly,
      },
    });
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const fieldErrors = {};
    for (const [field, e] of Object.entries(err.errors)) {
      fieldErrors[field] = e.message;
    }
    return res.status(422).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Some fields need attention.',
        fieldErrors,
      },
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      },
    });
  }

  // Unexpected: log it, never leak internals in production.
  // eslint-disable-next-line no-console
  console.error(err);
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: isProduction ? 'Something went wrong on our side.' : String(err?.message ?? err),
    },
  });
};

/** JSON 404 for unknown API paths (no HTML error pages in an API). */
export const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `No route matches ${req.method} ${req.originalUrl}`,
    },
  });
};
