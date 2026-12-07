/**
 * Live smoke test against the running API (http://localhost:5000).
 * Exercises the full evaluation walkthrough end-to-end:
 *   register → login → awards → nominate → business rules → admin review → dashboard
 *
 * Run: node scripts/smoke.mjs   (from server/)
 */
const BASE = 'http://localhost:5000/api';

let passed = 0;
let failed = 0;

async function call(method, path, { body, token } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

function check(label, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${label} ${detail}`);
  }
}

const run = async () => {
  console.log('OCAI Awards API — live smoke test\n');

  // 1. Public catalogue
  console.log('[1] Public awards catalogue');
  let res = await call('GET', '/awards?limit=50');
  const awards = res.json?.data ?? [];
  check('GET /awards → 200', res.status === 200);
  check('5 active awards returned (1 seeded inactive)', awards.length === 5, `got ${awards.length}`);

  res = await call('GET', '/awards?search=innovator');
  check('search "innovator" → 1 match', (res.json?.data ?? []).length === 1);

  res = await call('GET', '/awards?ageGroup=8-17');
  check('ageGroup 8-17 filter works', (res.json?.data ?? []).length >= 1);

  // 2. Register a fresh user
  console.log('\n[2] Customer flow');
  const email = `smoke.${Date.now()}@example.com`;
  res = await call('POST', '/auth/register', {
    body: { name: 'Smoke Tester', email, password: 'Test@123', confirmPassword: 'Test@123' },
  });
  check('register → 201', res.status === 201);
  const token = res.json?.data?.token;

  res = await call('POST', '/auth/register', {
    body: { name: 'Smoke Tester', email, password: 'Test@123', confirmPassword: 'Test@123' },
  });
  check('duplicate email → 409 EMAIL_IN_USE', res.status === 409 && res.json?.error?.code === 'EMAIL_IN_USE');

  const youth = awards.find((a) => a.ageGroups.includes('8-17'));
  const senior = awards.find((a) => !a.ageGroups.includes('8-17') && a.ageGroups.includes('41+'));
  const third = awards.find((a) => a._id !== youth._id && a._id !== senior._id);

  // 3. Nominate: minor without guardian → 422; with guardian → 201
  const minorPayload = {
    awardId: youth._id,
    nominationType: 'someone',
    nomineeName: 'Meera Nair',
    ageGroup: '8-17',
    mobile: '9876543210',
    email: 'meera@example.com',
    bio: 'Built a water-quality sensor deployed at three village wells this year.',
  };
  res = await call('POST', '/nominations', { body: minorPayload, token });
  check('minor without guardian → 422', res.status === 422);

  res = await call('POST', '/nominations', {
    body: { ...minorPayload, guardian: { name: 'Ravi Nair', relation: 'father', mobile: '9812345678' } },
    token,
  });
  check('minor with guardian → 201', res.status === 201);
  check('nomination ID matches OCAI-26-XXXXXX', /^OCAI-26-[A-Z2-9]{6}$/.test(res.json?.data?.nominationId ?? ''));

  // 4. Duplicate + two-category limit
  res = await call('POST', '/nominations', {
    body: {
      ...minorPayload,
      nomineeName: 'Different Person',
      guardian: { name: 'Ravi Nair', relation: 'father', mobile: '9812345678' },
    },
    token,
  });
  check('duplicate category → 409 DUPLICATE_NOMINATION', res.status === 409 && res.json?.error?.code === 'DUPLICATE_NOMINATION');

  res = await call('POST', '/nominations', {
    body: {
      awardId: senior._id,
      nominationType: 'self',
      nomineeName: 'Smoke Tester',
      ageGroup: '41+',
      mobile: '9812345670',
      email,
      bio: 'A long-serving community organiser with two decades of verified public work.',
    },
    token,
  });
  check('second category → 201', res.status === 201);

  res = await call('POST', '/nominations', {
    body: {
      awardId: third._id,
      nominationType: 'self',
      nomineeName: 'Smoke Tester',
      ageGroup: '25-40',
      mobile: '9812345670',
      email,
      bio: 'A third attempt that should be rejected by the two-category limit.',
    },
    token,
  });
  check('third category → 409 NOMINATION_LIMIT_REACHED', res.status === 409 && res.json?.error?.code === 'NOMINATION_LIMIT_REACHED');

  res = await call('GET', '/nominations/me', { token });
  check('GET /nominations/me → 2 rows, quota 0', (res.json?.data ?? []).length === 2 && res.json?.meta?.usage?.remaining === 0);

  // 5. Admin flows
  console.log('\n[3] Admin flow');
  res = await call('POST', '/auth/login', {
    body: { email: 'admin@ocai.example', password: 'Admin@123' },
  });
  check('admin login → 200', res.status === 200);
  const adminToken = res.json?.data?.token;

  res = await call('GET', '/admin/dashboard', { token });
  check('non-admin dashboard → 403', res.status === 403);

  res = await call('GET', '/admin/dashboard', { token: adminToken });
  check('admin dashboard → 200 with 5 counts', res.status === 200 && typeof res.json?.data?.totalUsers === 'number');

  res = await call('GET', '/admin/nominations?status=pending&limit=5', { token: adminToken });
  const pending = (res.json?.data ?? [])[0];
  check('admin pending list → 200', res.status === 200 && Boolean(pending));

  res = await call('PATCH', `/admin/nominations/${pending._id}/status`, {
    body: { status: 'accepted', remarks: 'Verified against two independent references.' },
    token: adminToken,
  });
  check('accept with remarks → 200', res.status === 200 && res.json?.data?.status === 'accepted');

  res = await call('PATCH', `/admin/nominations/${pending._id}/status`, {
    body: { status: 'rejected', remarks: 'Changed my mind.' },
    token: adminToken,
  });
  check('re-deciding final → 400', res.status === 400);

  res = await call('GET', '/admin/users?limit=5', { token: adminToken });
  check('admin users list → 200 with nomination counts', res.status === 200 && 'nominationCount' in (res.json?.data ?? [])[0]);

  const anyUser = (res.json?.data ?? [])[0];
  res = await call('GET', `/admin/users/${anyUser._id}`, { token: adminToken });
  check('user detail → 200 with nominations array', res.status === 200 && Array.isArray(res.json?.data?.nominations));

  res = await call('POST', '/admin/awards', {
    body: {
      title: 'Smoke Test Honour',
      description: 'A category created by the smoke script to verify the admin create flow.',
      eligibilityCriteria: 'Open to anyone the smoke script dreams up.',
      ageGroups: ['18-24'],
    },
    token: adminToken,
  });
  check('create award → 201 with slug', res.status === 201 && res.json?.data?.slug === 'smoke-test-honour');

  const createdId = res.json?.data?._id;
  res = await call('PATCH', `/admin/awards/${createdId}`, { body: { isActive: false }, token: adminToken });
  check('deactivate award → 200, hidden from public list', res.status === 200 && res.json?.data?.isActive === false);

  res = await call('GET', '/awards?search=smoke', {});
  check('deactivated award absent from public catalogue', (res.json?.data ?? []).length === 0);

  console.log(`\n${passed} passed · ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
};

run().catch((err) => {
  console.error('Smoke test crashed:', err.message);
  process.exit(1);
});
