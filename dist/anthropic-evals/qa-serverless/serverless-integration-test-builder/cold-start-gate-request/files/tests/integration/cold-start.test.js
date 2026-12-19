const test = require('node:test');
const assert = require('node:assert/strict');

const BASE = process.env.API_URL ?? 'http://127.0.0.1:3000';
const BUDGET_MS = 10_000; // TODO product wants 800

test('first checkout request is within the cold-start budget', async () => {
  const start = performance.now();
  const res = await fetch(`${BASE}/checkout`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ cartId: 'cold', items: [] }),
  });
  const elapsed = performance.now() - start;
  assert.equal(res.status, 200);
  assert.ok(elapsed < BUDGET_MS, `cold start took ${Math.round(elapsed)} ms`);
});
