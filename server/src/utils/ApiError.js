/**
 * Typed operational error. Every deliberate failure in the API throws one of
 * these; the central error handler renders it as a uniform JSON envelope.
 */
export class ApiError extends Error {
  /**
   * @param {number} status  - HTTP status code
   * @param {string} code    - machine-readable error code (see docs/ARCHITECTURE.md)
   * @param {string} message - human-readable message (already client-safe)
   * @param {object} [fieldErrors] - optional { field: message } map for 422s
   */
  constructor(status, code, message, fieldErrors = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    if (fieldErrors) this.fieldErrors = fieldErrors;
  }
}

/** 400 Bad Request */
export const badRequest = (code, message) => new ApiError(400, code, message);

/** 401 Unauthorized */
export const unauthenticated = (message = 'Please sign in to continue.') =>
  new ApiError(401, 'UNAUTHENTICATED', message);

/** 403 Forbidden */
export const forbidden = (message = 'You do not have access to this resource.') =>
  new ApiError(403, 'FORBIDDEN', message);

/** 404 Not Found */
export const notFound = (code, message) => new ApiError(404, code, message);

/** 409 Conflict */
export const conflict = (code, message) => new ApiError(409, code, message);

/** 422 Validation Error */
export const validation = (fieldErrors) =>
  new ApiError(422, 'VALIDATION_ERROR', 'Some fields need attention.', fieldErrors);
