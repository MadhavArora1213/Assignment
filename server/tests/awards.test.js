import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import { startTestDatabase, resetDatabase, stopTestDatabase } from './setup/db.js';
import { api, createUser, createAdmin, createAward, auth } from './helpers.js';

beforeAll(startTestDatabase);
beforeEach(resetDatabase);
afterAll(stopTestDatabase);

describe('GET /api/awards (public catalogue)', () => {
  it('lists only active awards with pagination meta', async () => {
    await createAward({ title: 'Active Award' });
    await createAward({ title: 'Retired Award', isActive: false });

    const res = await api.get('/api/awards');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Active Award');
    expect(res.body.meta.total).toBe(1);
  });

  it('searches case-insensitively across title and description', async () => {
    await createAward({ title: 'Technology Trailblazer' });
    await createAward({ title: 'Educator of the Year' });

    const res = await api.get('/api/awards?search=TRAILBLAZER');
    const low = await api.get('/api/awards?search=educator');

    expect(res.body.data.map((a) => a.title)).toEqual(['Technology Trailblazer']);
    expect(low.body.data.map((a) => a.title)).toEqual(['Educator of the Year']);
  });

  it('filters by age group', async () => {
    await createAward({ title: 'Youth Award', ageGroups: ['8-17', '18-24'] });
    await createAward({ title: 'Senior Award', ageGroups: ['41+'] });

    const res = await api.get('/api/awards?ageGroup=8-17');

    expect(res.body.data.map((a) => a.title)).toEqual(['Youth Award']);
  });
});

describe('POST /api/admin/awards (admin only)', () => {
  it('creates a category that appears in the public listing', async () => {
    const admin = await createAdmin();
    const res = await api
      .post('/api/admin/awards')
      .set(auth(admin.token))
      .send({
        title: 'Community Champion',
        description: 'For organisers who changed a neighbourhood for the better.',
        eligibilityCriteria: 'Open to all age groups with a documented initiative.',
        ageGroups: ['8-17', '25-40'],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.slug).toBe('community-champion');
    expect(res.body.data.isActive).toBe(true);

    const publicList = await api.get('/api/awards');
    expect(publicList.body.data.map((a) => a.title)).toContain('Community Champion');
  });

  it('rejects an invalid age group with 422', async () => {
    const admin = await createAdmin();
    const res = await api
      .post('/api/admin/awards')
      .set(auth(admin.token))
      .send({
        title: 'Bad Award',
        description: 'A fictional award with a broken age group value.',
        eligibilityCriteria: 'Open to nobody.',
        ageGroups: ['12-99'],
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('blocks unauthenticated (401) and non-admin (403) callers', async () => {
    const user = await createUser();
    const payload = {
      title: 'Blocked Award',
      description: 'A fictional award used to prove access control works.',
      eligibilityCriteria: 'Open to admins only.',
      ageGroups: ['18-24'],
    };

    const anonymous = await api.post('/api/admin/awards').send(payload);
    const forbidden = await api.post('/api/admin/awards').set(auth(user.token)).send(payload);

    expect(anonymous.status).toBe(401);
    expect(forbidden.status).toBe(403);
  });
});

describe('PATCH /api/admin/awards/:id (edit + activation)', () => {
  it('updates details and deactivates, hiding the award from the public list', async () => {
    const admin = await createAdmin();
    const award = await createAward();

    const edit = await api
      .patch(`/api/admin/awards/${award._id}`)
      .set(auth(admin.token))
      .send({ description: 'Updated description for the fictional test award.', eligibilityCriteria: 'Updated criteria.' });

    const deactivate = await api
      .patch(`/api/admin/awards/${award._id}`)
      .set(auth(admin.token))
      .send({ isActive: false });

    expect(edit.status).toBe(200);
    expect(edit.body.data.description).toContain('Updated description');
    expect(deactivate.status).toBe(200);
    expect(deactivate.body.data.isActive).toBe(false);

    const publicList = await api.get('/api/awards');
    expect(publicList.body.data).toHaveLength(0);

    const adminList = await api.get('/api/admin/awards').set(auth(admin.token));
    expect(adminList.body.data).toHaveLength(1); // still visible to admins
  });

  it('returns 404 for an unknown award id', async () => {
    const admin = await createAdmin();
    const res = await api
      .patch('/api/admin/awards/000000000000000000000000')
      .set(auth(admin.token))
      .send({ isActive: false });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('AWARD_NOT_FOUND');
  });
});
