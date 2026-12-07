import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { startTestDatabase, resetDatabase, stopTestDatabase } from './setup/db.js';
import { api, createUser, auth } from './helpers.js';

beforeAll(startTestDatabase);
beforeEach(resetDatabase);
afterAll(stopTestDatabase);

describe('POST /api/auth/register', () => {
  it('creates a user, returns a token and never leaks the password', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Asha Verma', email: 'asha@example.com', password: 'User@123', confirmPassword: 'User@123' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user).toMatchObject({ name: 'Asha Verma', email: 'asha@example.com', role: 'user' });
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('rejects a duplicate email with 409 EMAIL_IN_USE', async () => {
    const payload = {
      name: 'Asha Verma',
      email: 'asha@example.com',
      password: 'User@123',
      confirmPassword: 'User@123',
    };
    const first = await api.post('/api/auth/register').send(payload);
    const dup = await api.post('/api/auth/register').send(payload);

    expect(first.status).toBe(201);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('returns 422 with field errors for a weak password and mismatched confirm', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short', confirmPassword: 'different' });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    const fields = Object.keys(res.body.error.fieldErrors);
    expect(fields).toContain('password');
    expect(fields).toContain('confirmPassword');
  });
});

describe('POST /api/auth/login', () => {
  it('returns a working token for valid credentials', async () => {
    const { credentials } = await createUser();
    const res = await api
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });

    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(credentials.email);
  });

  it('uses the same message for unknown email and wrong password', async () => {
    const unknown = await api.post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Whatever1' });
    const { credentials } = await createUser();
    const wrong = await api.post('/api/auth/login').send({ email: credentials.email, password: 'Wrong@999' });

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknown.body.error.message).toBe(wrong.body.error.message);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the session user for a valid token', async () => {
    const { token, user } = await createUser();
    const res = await api.get('/api/auth/me').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(user.id);
  });

  it('returns 401 without a token and with a malformed token', async () => {
    const noToken = await api.get('/api/auth/me');
    const badToken = await api.get('/api/auth/me').set(auth('not-a-jwt'));

    expect(noToken.status).toBe(401);
    expect(badToken.status).toBe(401);
  });
});
