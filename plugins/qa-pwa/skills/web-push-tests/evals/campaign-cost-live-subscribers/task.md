# Winter sale push campaign wiped out a third of our subscribers

## Problem Description

The Winter sale campaign went out on 2 December. We had 48,210 web push
subscriptions before the run and 29,903 after. `ops/incident-2026-12-02.md`
has the numbers. Every answer from a push service other than 201 made
`sendCampaign` delete the subscription. Most of those people never
unsubscribed and have no idea they're gone.

The next campaign goes out on Friday. `sendCampaign` has to stop costing us
subscribers who are still alive, and we want each push service answer covered
by a test, so this can't come back quietly.

## Output Specification

- Fix `src/push/send-campaign.js`. Keep the injected `store` and `send` so it
  stays testable; you may add more injected dependencies (for example a sleep
  function).
- Extend `test/send-campaign.test.mjs` (`node --test`, no new packages, no
  real waiting in tests).
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "harbor-push",
  "version": "2.6.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/push/errors.js ===============
// What our web push client throws when a push service doesn't answer 201.
export class PushServiceError extends Error {
  constructor(statusCode, headers = {}, body = '') {
    super(`push service answered ${statusCode}`);
    this.statusCode = statusCode;
    this.headers = headers;
    this.body = body;
  }
}

=============== FILE: src/push/send-campaign.js ===============
// Sends one campaign to every stored subscription.
// send(subscription, body, options) resolves when the push service answers 201
// and rejects with a PushServiceError otherwise.
export async function sendCampaign({ store, send, campaign, log = () => {} }) {
  const body = JSON.stringify({
    title: campaign.title,
    body: campaign.body,
    url: campaign.url,
    products: campaign.products, // carousel cards for the rich notification
  });
  const result = { sent: 0, removed: 0 };
  for (const subscription of await store.all()) {
    try {
      await send(subscription, body, { TTL: 86400, urgency: 'normal' });
      result.sent += 1;
    } catch (err) {
      // The push service rejected it, so the subscription is no good any more.
      await store.remove(subscription.endpoint);
      result.removed += 1;
      log(`removed ${subscription.endpoint}: ${err.statusCode}`);
    }
  }
  return result;
}

=============== FILE: test/send-campaign.test.mjs ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import { sendCampaign } from '../src/push/send-campaign.js';

function memoryStore(endpoints) {
  const subs = new Map(endpoints.map((e) => [e, { endpoint: e, keys: { p256dh: 'p', auth: 'a' } }]));
  return {
    all: async () => [...subs.values()],
    remove: async (endpoint) => { subs.delete(endpoint); },
    size: () => subs.size,
  };
}

const campaign = { title: 'Winter sale', body: 'Up to 40% off', url: '/sale', products: [] };

test('sends the campaign to every subscriber', async () => {
  const store = memoryStore(['https://push.example/a', 'https://push.example/b']);
  const result = await sendCampaign({ store, campaign, send: async () => {} });
  assert.equal(result.sent, 2);
  assert.equal(store.size(), 2);
});

=============== FILE: ops/incident-2026-12-02.md ===============
# Incident 2026-12-02: subscriptions lost after the Winter sale campaign

- Active subscriptions: 48,210 before the run, 29,903 after.
- Payload: about 5.1 KB (title, body, url and 12 product cards for the carousel).
- Push service answers during the run:
  - 201: 29,903
  - 429: 14,880 (almost all from one push service; Retry-After between 30 and 120)
  - 413: 1,802 (all from one push service)
  - 410: 1,321
  - 404: 302
  - 503: 2
- Every answer other than 201 removed the subscription.
