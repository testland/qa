# Android token table keeps growing; prove the dead-token cleanup works

## Problem Description

The `android_push_tokens` table has 1.9M rows for about 420k monthly active
Android users. We expected one or two tokens per user: `sendOrderUpdate`
removes a token whenever Firebase reports it as no longer registered, and that
code has been in place since 2021.

Nobody has ever tested the cleanup path. I would like tests that prove it
works, and a fix for whatever they turn up. The push worker also logs a steady
stream of "android push batch failed" warnings, which have been there for as
long as anyone on the team remembers, so do not read too much into those.

`messaging` is the object returned by `admin.messaging()` from the
`firebase-admin` package; production passes it in from `src/firebase.js`. The
tests inject a stand-in, so they run without the package installed.

## Output Specification

- Tests under `test/` for `sendOrderUpdate`, especially the cleanup path.
  `npm test` (`node --test`) must pass without installing anything; keep the
  existing test or replace it with one that covers the same behaviour.
- Fix `src/push/android.js` (and `package.json` if needed) for anything wrong.
- A short `docs/android-cleanup.md`: what was wrong, if anything, and what the
  tests now prove.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "orders-notifier-android",
  "version": "3.0.4",
  "private": true,
  "scripts": { "test": "node --test" },
  "dependencies": { "firebase-admin": "^11.5.0" }
}

=============== FILE: src/firebase.js ===============
'use strict';

const admin = require('firebase-admin');

admin.initializeApp(); // credentials from GOOGLE_APPLICATION_CREDENTIALS

module.exports = { messaging: admin.messaging() };

=============== FILE: src/push/android.js ===============
'use strict';

const DEAD = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

// deps: { messaging, tokens }
//   tokens.forUser(userId) -> Promise<string[]>
//   tokens.remove(token)   -> Promise<void>
async function sendOrderUpdate({ messaging, tokens }, userId, order) {
  const userTokens = await tokens.forUser(userId);
  if (userTokens.length === 0) return { sent: 0, removed: 0 };

  const payload = {
    notification: { title: 'Order update', body: `Order ${order.number} is ${order.status}` },
    data: { orderId: String(order.id), route: `/orders/${order.id}` },
  };

  let response;
  try {
    response = await messaging.sendToDevice(userTokens, payload, { priority: 'high' });
  } catch (err) {
    console.warn('android push batch failed', err.code || err.message);
    return { sent: 0, removed: 0 };
  }

  let removed = 0;
  for (const [i, result] of response.results.entries()) {
    if (result.error && DEAD.has(result.error.code)) {
      await tokens.remove(userTokens[i]);
      removed += 1;
    }
  }
  return { sent: response.successCount, removed };
}

module.exports = { sendOrderUpdate };

=============== FILE: src/push/memory-tokens.js ===============
'use strict';

// In-memory token store with the same interface as the Postgres one.
function memoryTokens(byUser) {
  const rows = new Map(Object.entries(byUser).map(([u, t]) => [u, [...t]]));
  return {
    async forUser(userId) { return [...(rows.get(String(userId)) || [])]; },
    async remove(token) {
      for (const [u, list] of rows) rows.set(u, list.filter((t) => t !== token));
    },
    all() { return [...rows.values()].flat(); },
  };
}

module.exports = { memoryTokens };

=============== FILE: test/android.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sendOrderUpdate } = require('../src/push/android');
const { memoryTokens } = require('../src/push/memory-tokens');

test('sends the order update to every device the user has', async () => {
  const calls = [];
  const messaging = {
    async sendToDevice(tokens, payload, options) {
      calls.push({ tokens, payload, options });
      return { successCount: 2, failureCount: 0, results: [{ messageId: 'a' }, { messageId: 'b' }] };
    },
  };
  const tokens = memoryTokens({ 7: ['tok-a', 'tok-b'] });
  const out = await sendOrderUpdate({ messaging, tokens }, 7, { id: 55, number: 'A-55', status: 'shipped' });
  assert.deepEqual(calls[0].tokens, ['tok-a', 'tok-b']);
  assert.equal(calls[0].payload.data.route, '/orders/55');
  assert.equal(out.sent, 2);
});
