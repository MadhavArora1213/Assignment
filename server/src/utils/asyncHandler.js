/**
 * Wraps an async route handler and forwards rejections to next().
 * Keeps controllers free of try/catch noise.
 */
export const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};
