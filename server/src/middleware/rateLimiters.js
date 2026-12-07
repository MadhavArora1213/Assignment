import rateLimit from 'express-rate-limit';
import { isTest } from '../config/env.js';

const skip = () => isTest; // deterministic suites under NODE_ENV=test

/** General API budget: 300 requests / 15 min / IP. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many requests. Please try again later.' },
  },
});

/** Tighter budget on credential endpoints: 20 requests / 15 min / IP. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many attempts. Please wait a few minutes before trying again.',
    },
  },
});
