'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sync } = require('../scripts/testrail-sync');

function fakeClient() {
  const calls = [];
  return {
    calls,
    async get(path) { calls.push({ method: 'GET', path }); return []; },
    async post(path, body) { calls.push({ method: 'POST', path, body }); return { id: 77 }; },
  };
}

test('posts tagged results in one batch', async () => {
  const client = fakeClient();
  await sync({
    client, projectId: 3, suiteId: 12, runName: 'nightly · abc1234',
    tests: [
      { name: 'cart adds item [C101]', classname: 'cart', status: 'passed' },
      { name: 'cart applies promo [C102]', classname: 'cart', status: 'failed' },
    ],
  });
  const batch = client.calls.find((c) => c.path === 'add_results_for_cases/77');
  assert.equal(batch.body.results.length, 2);
});
