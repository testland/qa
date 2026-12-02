'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateUsername } = require('./username');

for (const handle of ['dana_k', 'zoë.m', 'José-Luis', 'Дмитрий', '山田たろう', 'kim2024']) {
  test(`accepts ${handle}`, () => {
    assert.equal(validateUsername(handle).ok, true);
  });
}

for (const handle of ['admin', 'Admin', 'SUPPORT', ' root ']) {
  test(`rejects reserved handle ${JSON.stringify(handle)}`, () => {
    assert.equal(validateUsername(handle).code, 'RESERVED');
  });
}

for (const handle of ['ab', 'has space', 'x'.repeat(31), '']) {
  test(`rejects malformed handle ${JSON.stringify(handle)}`, () => {
    assert.equal(validateUsername(handle).code, 'BAD_FORMAT');
  });
}

test('rejects non-strings', () => {
  assert.equal(validateUsername(null).code, 'NOT_A_STRING');
});
