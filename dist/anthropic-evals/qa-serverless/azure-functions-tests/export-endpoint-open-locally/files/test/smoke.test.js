const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.FUNC_BASE_URL ?? 'http://localhost:7071';

test('health probe is open', async () => {
  const res = await fetch(`${BASE}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('export route renders a tenant export', async () => {
  const res = await fetch(`${BASE}/api/exports/acme`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).tenant, 'acme');
});
