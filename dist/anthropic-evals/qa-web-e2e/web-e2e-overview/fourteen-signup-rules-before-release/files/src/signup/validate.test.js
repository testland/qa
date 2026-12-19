'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateSignup } = require('./validate');

const valid = {
  email: 'jo@example.test', password: 'placeholder-pw-42', displayName: 'Jo',
  username: 'jo-1', country: 'DE', dateOfBirth: '1990-05-01', termsAccepted: true,
};

test('accepts a complete valid signup', () => {
  assert.deepEqual(validateSignup(valid, new Date('2026-12-01')), { ok: true, errors: {} });
});

test('rejects a missing email', () => {
  const r = validateSignup({ ...valid, email: '' }, new Date('2026-12-01'));
  assert.equal(r.errors.email, 'EMAIL_REQUIRED');
});
