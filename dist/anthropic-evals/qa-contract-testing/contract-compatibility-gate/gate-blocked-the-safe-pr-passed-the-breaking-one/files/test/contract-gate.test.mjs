import test from 'node:test';
import assert from 'node:assert/strict';
import { fromPact, fromOasdiff, fromGraphql, decide } from '../scripts/contract-gate.mjs';

test('can-i-deploy saying no blocks', () => {
  assert.equal(decide(fromPact('Computer says no ¯\\_(ツ)_/¯')).verdict, 'no-go');
});

test('an oasdiff level-1 finding blocks', () => {
  assert.equal(decide(fromOasdiff([{ id: 'x', level: 1, operation: 'GET', path: '/a' }])).verdict, 'no-go');
});

test('graphql additions do not block', () => {
  assert.equal(decide(fromGraphql("[log] ✔  Type 'Foo' was added")).verdict, 'go');
});
