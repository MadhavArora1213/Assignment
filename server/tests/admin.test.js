import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { startTestDatabase, resetDatabase, stopTestDatabase } from './setup/db.js';
import { api, createUser, createAdmin, createAward, auth } from './helpers.js';

beforeAll(startTestDatabase);
beforeEach(resetDatabase);
afterAll(stopTestDatabase);

/** Submits one nomination on behalf of `user` for `award`. */
async function submit(user, award, overrides = {}) {
  return api
    .post('/api/nominations')
    .set(auth(user.token))
    .send({
      awardId: award._id.toString(),
      nominationType: 'self',
      nomineeName: 'Dev Patel',
      ageGroup: '18-24',
      mobile: '9812312312',
      email: 'dev@example.com',
      socialUrl: '',
      bio: 'A fictional nomination used to exercise the admin console endpoints.',
      ...overrides,
    });
}

describe('GET /api/admin/dashboard', () => {
  it('reports real counts: users, total, pending, accepted, rejected', async () => {
    const admin = await createAdmin(); // +1 user
    const u1 = await createUser();
    const u2 = await createUser();
    const award = await createAward();

    await submit(u1, award); // pending
    await submit(u2, award, { nomineeName: 'Another Person' }); // pending

    const before = await api.get('/api/admin/dashboard').set(auth(admin.token));
    expect(before.body.data).toMatchObject({
      totalUsers: 3,
      totalNominations: 2,
      pendingNominations: 2,
      acceptedNominations: 0,
      rejectedNominations: 0,
    });

    // decide one nomination, then re-check
    const list = await api.get('/api/admin/nominations').set(auth(admin.token));
    await api
      .patch(`/api/admin/nominations/${list.body.data[0]._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'accepted', remarks: 'Verified against two references.' });

    const after = await api.get('/api/admin/dashboard').set(auth(admin.token));
    expect(after.body.data).toMatchObject({
      pendingNominations: 1,
      acceptedNominations: 1,
      rejectedNominations: 0,
    });
  });
});

describe('GET /api/admin/nominations', () => {
  it('paginates, searches and filters by status', async () => {
    const admin = await createAdmin();
    const u1 = await createUser();
    const u2 = await createUser();
    const award = await createAward();

    const n1 = await submit(u1, award, { nomineeName: 'Meera Nair' });
    await submit(u2, award, { nomineeName: 'Dev Patel' });

    const page = await api.get('/api/admin/nominations?limit=1&page=1').set(auth(admin.token));
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta).toMatchObject({ page: 1, limit: 1, total: 2, pages: 2 });

    const search = await api.get('/api/admin/nominations?search=meera').set(auth(admin.token));
    expect(search.body.data.map((n) => n.nomineeName)).toEqual(['Meera Nair']);

    const decided = await api
      .patch(`/api/admin/nominations/${n1.body.data._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'rejected', remarks: 'Evidence did not meet the bar this cycle.' });

    expect(decided.body.data.status).toBe('rejected');

    const filter = await api.get('/api/admin/nominations?status=rejected').set(auth(admin.token));
    expect(filter.body.data).toHaveLength(1);
    expect(filter.body.data[0].nomineeName).toBe('Meera Nair');
  });

  it('returns full nominee detail including guardian data', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const award = await createAward();

    const created = await submit(user, award, {
      ageGroup: '8-17',
      guardian: { name: 'Ravi Nair', relation: 'father', mobile: '9812345678' },
    });

    const detail = await api
      .get(`/api/admin/nominations/${created.body.data._id}`)
      .set(auth(admin.token));

    expect(detail.status).toBe(200);
    expect(detail.body.data.guardian).toMatchObject({ name: 'Ravi Nair', relation: 'father' });
    expect(detail.body.data.award.title).toBe(award.title);
  });
});

describe('PATCH /api/admin/nominations/:id/status', () => {
  it('accepts a nomination with remarks and stamps the reviewer', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const award = await createAward();
    const { body } = await submit(user, award);

    const res = await api
      .patch(`/api/admin/nominations/${body.data._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'accepted', remarks: 'Strong, verifiable body of work.' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('accepted');
    expect(res.body.data.remarks).toBe('Strong, verifiable body of work.');
    expect(res.body.data.reviewedBy.name).toBe(admin.user.name);
    expect(res.body.data.reviewedAt).toBeTruthy();
  });

  it('requires remarks (422 without) and blocks re-deciding finals (400)', async () => {
    const admin = await createAdmin();
    const user = await createUser();
    const award = await createAward();
    const { body } = await submit(user, award);

    const noRemarks = await api
      .patch(`/api/admin/nominations/${body.data._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'accepted' });
    expect(noRemarks.status).toBe(422);
    expect(noRemarks.body.error.fieldErrors.remarks).toBeTruthy();

    await api
      .patch(`/api/admin/nominations/${body.data._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'accepted', remarks: 'Approved after review.' });

    const redecide = await api
      .patch(`/api/admin/nominations/${body.data._id}/status`)
      .set(auth(admin.token))
      .send({ status: 'rejected', remarks: 'Changed my mind.' });

    expect(redecide.status).toBe(400);
    expect(redecide.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });
});

describe('GET /api/admin/users', () => {
  it('lists users with nomination counts and a working search', async () => {
    const admin = await createAdmin();
    const u1 = await createUser({ name: 'Asha Verma', email: 'asha.users@example.com' });
    const u2 = await createUser({ name: 'Dev Patel', email: 'dev.users@example.com' });
    const award = await createAward();

    await submit(u1, award);
    await submit(u1, await createAward({ title: 'Second Award' }), { nomineeName: 'Second Person' });

    const list = await api.get('/api/admin/users').set(auth(admin.token));
    const byEmail = list.body.data.find((u) => u.email === 'asha.users@example.com');

    expect(list.body.data).toHaveLength(3);
    expect(byEmail.nominationCount).toBe(2);

    const search = await api.get('/api/admin/users?search=asha').set(auth(admin.token));
    expect(search.body.data.map((u) => u.name)).toEqual(['Asha Verma']);
  });

  it('returns a user’s own nominations in the detail view', async () => {
    const admin = await createAdmin();
    const u1 = await createUser();
    const u2 = await createUser();
    const award = await createAward();

    await submit(u1, award);
    await submit(u2, award, { nomineeName: 'Someone Else' });

    const res = await api.get(`/api/admin/users/${u1.user.id}`).set(auth(admin.token));

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(u1.credentials.email);
    expect(res.body.data.nominations).toHaveLength(1); // u2's submission excluded
  });
});

describe('RBAC on admin routes', () => {
  it('returns 401 without a token and 403 for a normal user on every admin route', async () => {
    const user = await createUser();

    const routes = [
      () => api.get('/api/admin/dashboard'),
      () => api.get('/api/admin/nominations'),
      () => api.get('/api/admin/users'),
      () => api.get('/api/admin/awards'),
    ];

    for (const makeRequest of routes) {
      const anonymous = await makeRequest();
      const forbidden = await makeRequest().set(auth(user.token));
      expect(anonymous.status).toBe(401);
      expect(forbidden.status).toBe(403);
    }
  });
});
