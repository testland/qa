'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { purgeUser } = require('../src/purge');

test('purges the user tag on the zone', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return { json: async () => ({ success: true, errors: [], result: { id: 'abc' } }) };
  };
  await purgeUser(42, { fetchImpl, zoneId: 'z1', token: 't' });
  assert.equal(calls[0].url, 'https://api.cloudflare.com/client/v4/zones/z1/purge_cache');
  assert.deepEqual(JSON.parse(calls[0].init.body), { tags: ['user-42'] });
});
