import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/User.js';
import { Award } from '../src/models/Award.js';

export const api = request(app);

/**
 * Registers a fresh user and returns { token, user, credentials }.
 * The email is unique per call so tests never collide on the unique index.
 */
export async function createUser(overrides = {}) {
  const suffix = Math.random().toString(36).slice(2, 9);
  const credentials = {
    name: 'Asha Verma',
    email: `asha.${suffix}@example.com`,
    password: 'User@123',
    ...overrides,
  };

  const res = await api
    .post('/api/auth/register')
    .send({ ...credentials, confirmPassword: credentials.password });

  return {
    token: res.body.data?.token ?? null,
    user: res.body.data?.user ?? null,
    credentials,
  };
}

/** Registers a user, promotes the DB record to admin, returns a fresh token. */
export async function createAdmin() {
  const { user, credentials } = await createUser({
    name: 'Priya Menon',
    email: `admin.${Math.random().toString(36).slice(2, 9)}@example.com`,
  });
  await User.findByIdAndUpdate(user.id, { role: 'admin' });

  const res = await api.post('/api/auth/login').send({
    email: credentials.email,
    password: credentials.password,
  });

  return {
    token: res.body.data.token,
    user: res.body.data.user,
    credentials,
  };
}

/** Creates an award directly in the DB (bypasses the API for fixture speed). */
export async function createAward(overrides = {}) {
  const title = overrides.title ?? `Award ${Math.random().toString(36).slice(2, 8)}`;
  return Award.create({
    title,
    slug: Award.slugify(title),
    description:
      overrides.description ??
      'A fictional award created for automated testing of the OCAI platform.',
    eligibilityCriteria: overrides.eligibilityCriteria ?? 'Open to fictional nominees only.',
    ageGroups: overrides.ageGroups ?? ['8-17', '18-24', '25-40', '41+'],
    isActive: overrides.isActive ?? true,
    ...('isActive' in overrides ? { isActive: overrides.isActive } : {}),
  });
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });
