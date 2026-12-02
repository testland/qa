'use strict';

const users = require('../../seed/users.json');

// Specs call e.g. userWith({ role: 'read_only', tier: 'pro' }) and log in as
// the first match.
function userWith(criteria) {
  const match = users.find((u) =>
    Object.entries({ status: 'active', ...criteria }).every(([k, v]) => u[k] === v),
  );
  if (!match) {
    const want = Object.entries(criteria).map(([k, v]) => `${k}=${v}`).join(' ');
    throw new Error(`no seeded user with ${want}`);
  }
  return match;
}

module.exports = { userWith };
