import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const signOptions = { expiresIn: env.JWT_EXPIRES_IN };

/**
 * Signs an access token for an authenticated user.
 * Payload stays minimal: subject + role (role is verified against the DB on
 * every request, so a stale token cannot carry a promoted/demoted identity).
 */
export function signToken(user) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    ...signOptions,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}
