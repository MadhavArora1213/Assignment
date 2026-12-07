import { User } from '../models/User.js';
import { signToken } from '../utils/tokens.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError, conflict } from '../utils/ApiError.js';

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

/** POST /api/auth/register */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw conflict('EMAIL_IN_USE', 'An account with this email already exists. Try signing in.');
  }

  const user = await User.create({ name, email, password });
  const token = signToken(user);

  res.status(201).json({ success: true, data: { user: publicUser(user), token } });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    // Identical response for both cases — no account enumeration.
    throw new ApiError(
      401,
      'INVALID_CREDENTIALS',
      'Email or password is incorrect. Check your details and try again.',
    );
  }

  const token = signToken(user);
  res.status(200).json({ success: true, data: { user: publicUser(user), token } });
});

/** GET /api/auth/me — session hydration for the SPA. */
export const me = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: publicUser(req.user) } });
});
