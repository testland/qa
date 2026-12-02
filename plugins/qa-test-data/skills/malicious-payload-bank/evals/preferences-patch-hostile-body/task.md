# PATCH /me/preferences needs hostile-body tests before the pen test

## Problem Description

An external pen test starts in two weeks and the preferences endpoint is in
scope. `PATCH /me/preferences` takes whatever JSON the client sends and merges
it into the user's stored preferences with our own `deepMerge`, because
clients only send the keys they want to change. The handler body is
`applyPreferencesPatch` in `src/preferences.js`; `rawBody` is the request body
exactly as it arrives.

Today the only tests are happy-path ones. We want the hostile cases written
down as tests before the testers find them for us, and anything the tests
expose fixed in the same change.

Partial updates are a hard requirement: a client that sends
`{"notifications":{"push":true}}` must still keep its other notification
settings.

## Output Specification

1. Add `src/preferences.hostile.test.js` with the hostile request bodies you
   think this endpoint will face, each run through `applyPreferencesPatch` and
   each asserting what must be true after the call, not merely that it did not
   throw.
2. Fix `src/merge.js` and/or `src/preferences.js` for every problem the new
   tests expose. Do not change `src/access.js`.
3. Leave `src/preferences.test.js` unchanged; it must still pass.
4. Run `npm test` before you finish; everything must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "profile-api",
  "version": "2.8.1",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/merge.js ===============
'use strict';

function isMergeable(value) {
  return value !== null && (typeof value === 'object' || typeof value === 'function');
}

// Recursively copies `source` into `target`. Used for PATCH-style updates
// where the client sends only the keys it wants to change.
function deepMerge(target, source) {
  for (const key of Object.keys(source)) {
    if (key === '__proto__') continue;
    const incoming = source[key];
    if (isMergeable(incoming) && isMergeable(target[key])) {
      deepMerge(target[key], incoming);
    } else {
      target[key] = incoming;
    }
  }
  return target;
}

module.exports = { deepMerge };

=============== FILE: src/preferences.js ===============
'use strict';

const { deepMerge } = require('./merge');

const DEFAULTS = {
  theme: 'light',
  locale: 'en-US',
  notifications: { email: true, push: false, digest: 'weekly' },
  layout: { density: 'comfortable', sidebar: 'expanded' },
};

// Handler body for PATCH /me/preferences. `rawBody` is the request body
// exactly as it arrived on the wire.
function applyPreferencesPatch(stored, rawBody) {
  let patch;
  try {
    patch = JSON.parse(rawBody);
  } catch {
    return { ok: false, code: 'INVALID_JSON' };
  }
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) {
    return { ok: false, code: 'NOT_AN_OBJECT' };
  }
  const next = deepMerge(structuredClone(stored ?? DEFAULTS), patch);
  return { ok: true, code: null, preferences: next };
}

module.exports = { applyPreferencesPatch, DEFAULTS };

=============== FILE: src/access.js ===============
'use strict';

// Session user objects are plain objects built from the users table.
function canOpenAdminConsole(user) {
  return user.isAdmin === true;
}

module.exports = { canOpenAdminConsole };

=============== FILE: src/preferences.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { applyPreferencesPatch, DEFAULTS } = require('./preferences');

test('changes a top-level preference', () => {
  const result = applyPreferencesPatch(DEFAULTS, '{"theme":"dark"}');
  assert.equal(result.ok, true);
  assert.equal(result.preferences.theme, 'dark');
  assert.equal(result.preferences.locale, 'en-US');
});

test('changes one nested key and keeps its siblings', () => {
  const result = applyPreferencesPatch(DEFAULTS, '{"notifications":{"push":true}}');
  assert.deepEqual(result.preferences.notifications, { email: true, push: true, digest: 'weekly' });
});

test('does not mutate the stored preferences', () => {
  const stored = structuredClone(DEFAULTS);
  applyPreferencesPatch(stored, '{"layout":{"density":"compact"}}');
  assert.equal(stored.layout.density, 'comfortable');
});

test('rejects a body that is not JSON', () => {
  assert.equal(applyPreferencesPatch(DEFAULTS, '{theme:dark}').code, 'INVALID_JSON');
});
