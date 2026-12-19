const test = require('node:test');
const assert = require('node:assert/strict');
const { flatten, report } = require('../scripts/coverage-report');

test('flatten produces dotted keys', () => {
  assert.deepEqual(flatten({ a: { b: 'x', c: 'y' } }), ['a.b', 'a.c']);
});

test('every locale is fully covered', () => {
  for (const row of report()) assert.equal(row.pct, 100, row.locale);
});
