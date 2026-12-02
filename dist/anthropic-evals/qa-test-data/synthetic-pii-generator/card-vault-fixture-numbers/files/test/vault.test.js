'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { tokenize } = require('../src/vault');

test('tokenizes a Visa card', () => {
  const result = tokenize('4242 4242 4242 4242', new Map());
  assert.equal(result.ok, true);
  assert.equal(result.brand, 'visa');
  assert.equal(result.last4, '4242');
});
