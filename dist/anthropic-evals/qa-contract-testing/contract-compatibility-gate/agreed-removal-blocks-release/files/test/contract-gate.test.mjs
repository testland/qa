import test from 'node:test';
import assert from 'node:assert/strict';
import { fromOasdiff, fromBuf, decide } from '../scripts/contract-gate.mjs';

test('an oasdiff ERR blocks', () => {
  const r = decide(fromOasdiff([{ id: 'response-success-status-removed', level: 3, operation: 'GET', path: '/v1/orders', text: 'x' }]));
  assert.equal(r.verdict, 'no-go');
});

test('no findings is a go', () => {
  assert.equal(decide([...fromOasdiff([]), ...fromBuf('')]).verdict, 'go');
});
