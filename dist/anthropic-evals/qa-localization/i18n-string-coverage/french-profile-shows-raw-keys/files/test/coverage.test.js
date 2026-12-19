const test = require('node:test');
const assert = require('node:assert/strict');
const { load, flatten, coverage } = require('../scripts/coverage');

test('flatten produces dotted keys', () => {
  assert.deepEqual(flatten({ a: { b: 'x' }, c: 'y' }), ['a.b', 'c']);
});

test('every shipped locale is complete', () => {
  const en = load('en');
  for (const code of ['de', 'fr', 'he']) assert.equal(coverage(en, load(code)), 100, code);
});
