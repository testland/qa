'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateUsers } = require('../scripts/generate-staging-users');

test('generates 200 users with unique emails', () => {
  const users = generateUsers();
  assert.equal(users.length, 200);
  assert.equal(new Set(users.map((u) => u.email)).size, 200);
});

test('is reproducible', () => {
  assert.deepEqual(generateUsers(), generateUsers());
});
