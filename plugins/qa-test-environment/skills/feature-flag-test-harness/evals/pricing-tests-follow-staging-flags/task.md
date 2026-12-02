# Pricing tests break whenever someone flips a flag on staging

## Problem Description

`test/pricing.test.js` connects to the staging flag service before running.
Twice this month someone switched `new_pricing` off on staging while testing
something else, and our pipeline went red in the middle of a release; once it
was switched on for a single user cohort and the tests flickered depending on
which evaluation came back first.

We want these tests to give the same answer no matter what anyone does to the
flag service, and to cover pricing with `new_pricing` on and with it off, not
just whichever state staging happens to be in. A `bulk_tiers` flag lands in
pricing next sprint, and more after that, so the next flagged pricing test
should be easy to write correctly.

## Output Specification

- Change the tests under `test/` (add helper files there if you want).
- Do not change anything under `src/`.
- No new dependencies; `@openfeature/server-sdk` is already installed.
- `npm test` must not need network access or any `FLAG_SERVICE_*` variable.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "pricing-service",
  "version": "3.8.1",
  "private": true,
  "scripts": {
    "test": "node --test"
  },
  "dependencies": {
    "@openfeature/server-sdk": "1.20.2"
  }
}

=============== FILE: .env.test ===============
FLAG_SERVICE_URL=https://flags.staging.example.internal
FLAG_SERVICE_TOKEN=set-in-ci-secrets

=============== FILE: src/flags/index.js ===============
'use strict';

const { OpenFeature } = require('@openfeature/server-sdk');
const { HttpFlagProvider } = require('./http-provider');

// Called once at service start-up (and by the tests).
async function initFlags() {
  await OpenFeature.setProviderAndWait(new HttpFlagProvider({
    url: process.env.FLAG_SERVICE_URL,
    token: process.env.FLAG_SERVICE_TOKEN,
  }));
}

function flags() {
  return OpenFeature.getClient('pricing');
}

module.exports = { initFlags, flags };

=============== FILE: src/flags/http-provider.js ===============
'use strict';

// Thin OpenFeature provider over the company flag service's REST API.
class HttpFlagProvider {
  constructor({ url, token }) {
    this.metadata = { name: 'http-flag-service' };
    this.url = url;
    this.token = token;
  }

  async resolveBooleanEvaluation(flagKey, defaultValue, context) {
    const res = await fetch(`${this.url}/v1/evaluate/${flagKey}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ context }),
    });
    if (!res.ok) throw new Error(`flag service ${res.status}`);
    const { value, variant } = await res.json();
    return { value, variant, reason: 'TARGETING_MATCH' };
  }
}

module.exports = { HttpFlagProvider };

=============== FILE: src/pricing.js ===============
'use strict';

const { flags } = require('./flags');

function tieredDiscount(subtotal) {
  if (subtotal >= 50000) return Math.round(subtotal * 0.12);
  if (subtotal >= 20000) return Math.round(subtotal * 0.08);
  if (subtotal >= 5000) return Math.round(subtotal * 0.03);
  return 0;
}

function flatDiscount(subtotal) {
  return subtotal >= 10000 ? Math.round(subtotal * 0.05) : 0;
}

async function quote(cart) {
  const subtotal = cart.lines.reduce((sum, l) => sum + l.unitPence * l.qty, 0);
  const tiered = await flags().getBooleanValue('new_pricing', false);
  const discount = tiered ? tieredDiscount(subtotal) : flatDiscount(subtotal);
  return { subtotal, discount, total: subtotal - discount, model: tiered ? 'tiered' : 'flat' };
}

module.exports = { quote };

=============== FILE: test/pricing.test.js ===============
'use strict';

const { before, test } = require('node:test');
const assert = require('node:assert/strict');
const { initFlags, flags } = require('../src/flags');
const { quote } = require('../src/pricing');

before(async () => {
  await initFlags(); // staging flag service, see .env.test
});

test('new pricing is enabled', async () => {
  assert.equal(await flags().getBooleanValue('new_pricing', false), true);
});

test('a 250 pound cart gets the 8% tier', async () => {
  const q = await quote({ lines: [{ unitPence: 12500, qty: 2 }] });
  assert.equal(q.discount, 2000);
});

test('a 30 pound cart gets no discount', async () => {
  const q = await quote({ lines: [{ unitPence: 1500, qty: 2 }] });
  assert.equal(q.discount, 0);
});
