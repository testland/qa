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
