import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

test('browse returns listings with their seller', async () => {
  const server = buildServer();
  const res = await server.executeOperation({
    query: `{ browse(category: "lamps", first: 3) { title price seller { name } } }`,
  });

  assert.equal(res.body.kind, 'single');
  assert.equal(res.body.singleResult.errors, undefined);
  assert.equal(res.body.singleResult.data.browse.length, 3);
});
