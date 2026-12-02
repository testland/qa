# Signup handle rules need hostile-input tests before self-serve launch

## Problem Description

Self-serve signup opens next month. Until now every account was created by
our onboarding team, so nobody outside the company has ever picked their own
handle. The security review signed off on the launch on one condition: the
handle rules in `src/username.js` get a proper set of adversarial tests, and
whatever those tests turn up gets fixed before the form goes live.

Handles are public. They appear next to every comment, in @mentions, and on
the staff badge list, and the reserved list keeps the handles our staff and
system accounts use out of customers' hands.

One thing is not up for negotiation: last year product decided that handles
may use letters from any script, so customers can sign up in their own
language. Whatever you change, `Дмитрий`, `山田たろう` and friends must keep
working.

## Output Specification

1. Add `src/username.adversarial.test.js` with the hostile inputs you think a
   public handle field will actually face. Every rejecting case asserts the
   specific code it expects, not just `ok === false`.
2. Fix `src/username.js` for every hole those tests expose. If you need a new
   rejection code, add it and use it.
3. Leave `src/username.test.js` unchanged; it must still pass.
4. Run `npm test` before you finish; everything must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "accounts-service",
  "version": "3.4.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/username.js ===============
'use strict';

// Public handles: shown next to every comment, in @mentions, and on the
// staff badge list. Product decision (2025): handles may use letters from
// any script so customers can sign up in their own language.
const HANDLE_PATTERN = /^[\p{L}\p{N}_.-]{3,30}$/u;

// Handles nobody outside the company may register.
const RESERVED = new Set([
  'admin', 'administrator', 'root', 'support', 'security',
  'billing', 'staff', 'moderator', 'system',
]);

function validateUsername(input) {
  if (typeof input !== 'string') {
    return { ok: false, code: 'NOT_A_STRING' };
  }
  const handle = input.trim();
  if (!HANDLE_PATTERN.test(handle)) {
    return { ok: false, code: 'BAD_FORMAT' };
  }
  if (RESERVED.has(handle.toLowerCase())) {
    return { ok: false, code: 'RESERVED' };
  }
  return { ok: true, code: null, handle };
}

module.exports = { validateUsername, RESERVED };

=============== FILE: src/username.test.js ===============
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
