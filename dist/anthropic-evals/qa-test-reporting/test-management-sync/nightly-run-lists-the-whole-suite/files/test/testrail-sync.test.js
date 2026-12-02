'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sync } = require('../scripts/testrail-sync');

function fakeClient() {
  const calls = [];
  return {
    calls,
    async get(path) { calls.push({ method: 'GET', path }); return []; },
    async post(path, body) { calls.push({ method: 'POST', path, body }); return { id: 901 }; },
  };
}

test('opens a run in the right project and suite', async () => {
  const client = fakeClient();
  const tests = [{ name: 'cart adds item [C101]', status: 'passed', time: 1.2, message: '' }];
  await sync({ client, projectId: 3, suiteId: 12, runName: 'nightly · abc1234', tests });
  assert.equal(client.calls[0].path, 'add_run/3');
  assert.equal(client.calls[0].body.suite_id, 12);
  assert.equal(client.calls[0].body.name, 'nightly · abc1234');
});
