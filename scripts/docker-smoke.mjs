import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:3001';
const mode = process.argv[2];
assert.ok(mode === 'create' || mode === 'verify');
assert.ok(process.env.DEMO_PASSWORD, 'Require a configured demo password');
const id = 'VR-987654';
const request = async (path, method = 'GET', body, token) =>
  fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const home = await request('/');
assert.equal(home.status, 200);
assert.match(await home.text(), /<div id="root"/);
const media = await fetch(base + '/media/civicflow-walkthrough.mp4', {
  headers: { Range: 'bytes=0-1023' },
});
assert.equal(media.status, 206);
assert.match(media.headers.get('content-type') || '', /video\/mp4/);
assert.equal((await media.arrayBuffer()).byteLength, 1024);
assert.equal((await fetch(base + '/media/civicflow-walkthrough-poster.jpg')).status, 200);

const health = await request('/healthz');
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { status: 'ok' });
assert.equal((await request('/api/cases')).status, 401);
assert.equal(
  (await request('/api/login', 'POST', { role: 'intake', password: 'demo-only' })).status,
  401,
);
const login = await request('/api/login', 'POST', {
  role: 'intake',
  password: process.env.DEMO_PASSWORD,
});
assert.equal(login.status, 200);
const { token } = await login.json();
const cases = await request('/api/cases', 'GET', undefined, token);
assert.equal(cases.status, 200);
assert.ok(
  (await cases.json()).some((record) => record.id === 'VR-1042'),
  'Synthetic seed must exist',
);

if (mode === 'create') {
  const created = await request(
    '/api/cases',
    'POST',
    { id, name: 'Container QA', village: 'Training village', gata: '123', khata: '001' },
    token,
  );
  assert.equal(created.status, 201);
  const advisory = await request(
    '/api/cases/' + id + '/assist',
    'POST',
    { lang: 'hi', version: 0 },
    token,
  );
  assert.equal(advisory.status, 200);
  assert.equal((await advisory.json()).mode, 'mock-rule-based');
} else {
  const detail = await request('/api/cases/' + id, 'GET', undefined, token);
  assert.equal(detail.status, 200);
  const record = await detail.json();
  assert.equal(record.case.id, id);
  assert.equal(record.case.stage, 'intake');
  assert.ok(record.events.some((event) => event.kind === 'created'));
  assert.ok(record.events.some((event) => event.kind === 'assist'));
}
console.log('Docker smoke ' + mode + ' passed (synthetic data only)');
