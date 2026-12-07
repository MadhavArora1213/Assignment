import { User } from '../models/User.js';
import { verifyToken } from '../utils/tokens.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { unauthenticated, forbidden } from '../utils/ApiError.js';

/**
 * Verifies the Bearer token, loads the user from the DB and attaches it to
 * req.user. Role is re-read from the document (not trusted from the payload),
 * so a token signed before a role change cannot escalate privileges.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw unauthenticated('Please sign in to continue.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw unauthenticated('Your session has expired. Please sign in again.');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw unauthenticated('Account not found. Please sign in again.');
  }

  req.user = user;
  next();
});

/** Gate for admin-only routes. Requires requireAuth to have run first. */
export const requireAdmin = (req, _res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    next(forbidden('Admin access is required.'));
    return;
  }
  next();
};
