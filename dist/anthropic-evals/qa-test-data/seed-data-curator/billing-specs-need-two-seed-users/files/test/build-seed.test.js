'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildUsers } = require('../scripts/build-seed');

test('one user per role x tier cell', () => {
  assert.equal(buildUsers().length, 16);
});

test('logins are unique and at example.com', () => {
  const emails = buildUsers().map((u) => u.email);
  assert.equal(new Set(emails).size, emails.length);
  for (const e of emails) assert.match(e, /@example\.com$/);
});
