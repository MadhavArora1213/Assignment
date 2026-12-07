import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { startTestDatabase, resetDatabase, stopTestDatabase } from './setup/db.js';
import { api, createUser, createAward, auth } from './helpers.js';

beforeAll(startTestDatabase);
beforeEach(resetDatabase);
afterAll(stopTestDatabase);

/** A complete, valid submission payload for the given award. */
const basePayload = (awardId, overrides = {}) => ({
  awardId,
  nominationType: 'self',
  nomineeName: 'Dev Patel',
  ageGroup: '18-24',
  mobile: '9812312312',
  email: 'dev@example.com',
  socialUrl: 'https://github.com/devpatel',
  bio: 'Dev shipped a ride-sharing dispatch app used by two rural ambulance networks this year.',
  ...overrides,
});

describe('POST /api/nominations — happy path', () => {
  it('creates a submission with a unique OCAI-26 nomination ID', async () => {
    const { token } = await createUser();
    const award = await createAward();

    const res = await api.post('/api/nominations').set(auth(token)).send(basePayload(award._id.toString()));

    expect(res.status).toBe(201);
    expect(res.body.data.nominationId).toMatch(/^OCAI-26-[A-Z2-9]{6}$/);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.award.title).toBe(award.title);
  });

  it('generates non-repeating IDs across submissions from different users', async () => {
    const a = await createUser();
    const b = await createUser();
    const award = await createAward();

    const first = await api.post('/api/nominations').set(auth(a.token)).send(basePayload(award._id.toString()));
    const second = await api.post('/api/nominations').set(auth(b.token)).send(basePayload(award._id.toString(), { nomineeName: 'Other Person' }));

    expect(first.body.data.nominationId).not.toBe(second.body.data.nominationId);
  });

  it('accepts a minor with complete guardian information', async () => {
    const { token } = await createUser();
    const award = await createAward();

    const res = await api.post('/api/nominations').set(auth(token)).send(
      basePayload(award._id.toString(), {
        nominationType: 'someone',
        nomineeName: 'Meera Nair',
        ageGroup: '8-17',
        guardian: { name: 'Ravi Nair', relation: 'father', mobile: '9812345678' },
      }),
    );

    expect(res.status).toBe(201);
    expect(res.body.data.guardian.name).toBe('Ravi Nair');
  });

  it('requires authentication (401 without a token)', async () => {
    const award = await createAward();
    const res = await api.post('/api/nominations').send(basePayload(award._id.toString()));
    expect(res.status).toBe(401);
  });
});

describe('POST /api/nominations — business rules', () => {
  it('prevents a duplicate nomination in the same category (409)', async () => {
    const { token } = await createUser();
    const award = await createAward();

    const first = await api.post('/api/nominations').set(auth(token)).send(basePayload(award._id.toString()));
    const dup = await api.post('/api/nominations').set(auth(token)).send(
      basePayload(award._id.toString(), { nomineeName: 'Another Name' }),
    );

    expect(first.status).toBe(201);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_NOMINATION');
  });

  it('caps each account at two distinct award categories (409)', async () => {
    const { token } = await createUser();
    const one = await createAward({ title: 'Award One' });
    const two = await createAward({ title: 'Award Two' });
    const three = await createAward({ title: 'Award Three' });

    await api.post('/api/nominations').set(auth(token)).send(basePayload(one._id.toString()));
    await api.post('/api/nominations').set(auth(token)).send(
      basePayload(two._id.toString(), { nomineeName: 'Second Person' }),
    );
    const res = await api.post('/api/nominations').set(auth(token)).send(
      basePayload(three._id.toString(), { nomineeName: 'Third Person' }),
    );

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOMINATION_LIMIT_REACHED');
  });

  it('requires guardian details for the 8–17 age group (422)', async () => {
    const { token } = await createUser();
    const award = await createAward();

    const res = await api.post('/api/nominations').set(auth(token)).send(
      basePayload(award._id.toString(), { ageGroup: '8-17' }), // no guardian
    );

    expect(res.status).toBe(422);
    expect(res.body.error.fieldErrors.guardian).toBeTruthy();
  });

  it('rejects guardian details submitted for an adult age group', async () => {
    const { token } = await createUser();
    const award = await createAward();

    const res = await api.post('/api/nominations').set(auth(token)).send(
      basePayload(award._id.toString(), {
        guardian: { name: 'Ravi Nair', relation: 'father', mobile: '9812345678' },
      }),
    );

    expect(res.status).toBe(422);
    expect(res.body.error.fieldErrors.guardian).toContain('8–17');
  });

  it('blocks nominations for a deactivated award (400)', async () => {
    const { token } = await createUser();
    const award = await createAward({ isActive: false });

    const res = await api.post('/api/nominations').set(auth(token)).send(basePayload(award._id.toString()));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AWARD_INACTIVE');
  });

  it('rejects a too-short biography with a field error (422)', async () => {
    const { token } = await createUser();
    const award = await createAward();

    const res = await api.post('/api/nominations').set(auth(token)).send(
      basePayload(award._id.toString(), { bio: 'Too short.' }),
    );

    expect(res.status).toBe(422);
    expect(res.body.error.fieldErrors.bio).toBeTruthy();
  });
});

describe('GET /api/nominations/me', () => {
  it('returns only the caller’s submissions with quota information', async () => {
    const a = await createUser();
    const b = await createUser();
    const awardOne = await createAward({ title: 'Award One' });
    const awardTwo = await createAward({ title: 'Award Two' });

    await api.post('/api/nominations').set(auth(a.token)).send(basePayload(awardOne._id.toString()));
    await api.post('/api/nominations').set(auth(a.token)).send(
      basePayload(awardTwo._id.toString(), { nomineeName: 'Second Person' }),
    );
    await api.post('/api/nominations').set(auth(b.token)).send(
      basePayload(awardOne._id.toString(), { nomineeName: 'Someone Else' }),
    );

    const res = await api.get('/api/nominations/me').set(auth(a.token));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.every((n) => n.award)).toBe(true);
    expect(res.body.meta.usage.remaining).toBe(0);
    expect(res.body.meta.usage.categories).toHaveLength(2);
  });
});
