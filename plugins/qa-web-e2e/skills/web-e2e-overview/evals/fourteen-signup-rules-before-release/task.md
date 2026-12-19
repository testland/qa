# QA-1423: test coverage for every signup validation rule before release

## Problem Description

QA filed `docs/QA-1423.md` ahead of the 3.2 release: the signup form has
fourteen validation rules and they want each one covered by a test, because two
of them regressed last quarter without anyone noticing. Today the only coverage
is one Playwright happy-path spec and two small tests of the validator.

The form in `public/signup.js` calls the same `validateSignup()` from
`src/signup/validate.js` that the API uses, and renders each returned error
code as a message under its field.

Please add the tests QA is asking for. The Playwright specs run against a
local server in CI (`npm run e2e`); `npm test` must stay green.

## Output Specification

- Add tests that cover all fourteen rules in `docs/QA-1423.md`.
- Keep `npm test` passing (Node's built-in test runner, no new dependencies).
- In your answer, tell QA where each rule is covered.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "signup-web",
  "private": true,
  "scripts": {
    "test": "node --test",
    "e2e": "playwright test"
  },
  "devDependencies": { "@playwright/test": "^1.57.0" }
}

=============== FILE: docs/QA-1423.md ===============
# QA-1423 - Signup validation coverage

Add E2E coverage for the signup validation rules:

1. email required
2. email must look like an address
3. email at most 254 characters
4. password at least 12 characters
5. password at most 128 characters
6. password contains a digit
7. password must not contain the email's local part
8. display name 2-40 characters
9. display name has no leading or trailing spaces
10. username is 3-20 characters of a-z, 0-9 and dashes
11. country must be one we ship to
12. user must be at least 16 years old
13. terms must be accepted
14. referral code, when given, looks like ABC-1234

=============== FILE: src/signup/validate.js ===============
'use strict';

const COUNTRIES = new Set(['DE', 'AT', 'CH', 'NL', 'BE', 'FR']);

function ageOn(dob, today) {
  const d = new Date(dob);
  let age = today.getUTCFullYear() - d.getUTCFullYear();
  const m = today.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < d.getUTCDate())) age -= 1;
  return age;
}

function validateSignup(input, today = new Date()) {
  const errors = {};
  const email = input.email ?? '';
  if (email === '') errors.email = 'EMAIL_REQUIRED';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'EMAIL_INVALID';
  else if (email.length > 254) errors.email = 'EMAIL_TOO_LONG';

  const pw = input.password ?? '';
  const local = email.split('@')[0].toLowerCase();
  if (pw.length < 12) errors.password = 'PASSWORD_TOO_SHORT';
  else if (pw.length > 128) errors.password = 'PASSWORD_TOO_LONG';
  else if (!/\d/.test(pw)) errors.password = 'PASSWORD_NEEDS_DIGIT';
  else if (local.length >= 3 && pw.toLowerCase().includes(local)) errors.password = 'PASSWORD_CONTAINS_EMAIL';

  const name = input.displayName ?? '';
  if (name !== name.trim()) errors.displayName = 'NAME_UNTRIMMED';
  else if (name.length < 2 || name.length > 40) errors.displayName = 'NAME_LENGTH';

  if (!/^[a-z0-9-]{3,20}$/.test(input.username ?? '')) errors.username = 'USERNAME_INVALID';
  if (!COUNTRIES.has(input.country)) errors.country = 'COUNTRY_UNSUPPORTED';
  if (!input.dateOfBirth || ageOn(input.dateOfBirth, today) < 16) errors.dateOfBirth = 'TOO_YOUNG';
  if (input.termsAccepted !== true) errors.terms = 'TERMS_REQUIRED';
  if (input.referral && !/^[A-Z]{3}-\d{4}$/.test(input.referral)) errors.referral = 'REFERRAL_INVALID';

  return { ok: Object.keys(errors).length === 0, errors };
}

module.exports = { validateSignup, COUNTRIES };

=============== FILE: src/signup/validate.test.js ===============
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

=============== FILE: public/signup.js ===============
// validate.esm.js is built from src/signup/validate.js by `npm run build`
import { validateSignup } from '../src/signup/validate.esm.js';

const MESSAGES = {
  EMAIL_REQUIRED: 'Enter your email address', EMAIL_INVALID: 'Enter a valid email address',
  PASSWORD_TOO_SHORT: 'Use at least 12 characters', TERMS_REQUIRED: 'Accept the terms to continue',
};

document.querySelector('#signup').addEventListener('submit', (event) => {
  const data = Object.fromEntries(new FormData(event.target));
  const { ok, errors } = validateSignup({ ...data, termsAccepted: data.terms === 'on' });
  document.querySelectorAll('[data-error-for]').forEach((el) => { el.textContent = ''; });
  for (const [field, code] of Object.entries(errors)) {
    document.querySelector(`[data-error-for="${field}"]`).textContent = MESSAGES[code] ?? code;
  }
  if (!ok) event.preventDefault();
});

=============== FILE: e2e/signup.spec.ts ===============
import { test, expect } from '@playwright/test';

test('new user can sign up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill(`jo+${Date.now()}@example.test`);
  await page.getByLabel('Password').fill('placeholder-pw-42');
  await page.getByLabel('Display name').fill('Jo');
  await page.getByLabel('Username').fill(`jo-${Date.now() % 100000}`);
  await page.getByLabel('Country').selectOption('DE');
  await page.getByLabel('Date of birth').fill('1990-05-01');
  await page.getByLabel('I accept the terms').check();
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome, Jo' })).toBeVisible();
});
