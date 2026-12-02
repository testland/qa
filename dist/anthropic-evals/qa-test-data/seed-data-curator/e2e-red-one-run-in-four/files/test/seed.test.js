'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildUsers } = require('../scripts/seed');

test('builds 60 users at example.com', () => {
  const users = buildUsers();
  assert.equal(users.length, 60);
  for (const u of users) assert.match(u.email, /@example\.com$/);
});
