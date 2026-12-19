# Nightly network-fault suite is red every night and nobody trusts it

## Problem Description

We added `test/chaos/` to the nightly job in November: three test files that
inject a fault through Toxiproxy (running in the nightly compose stack) and call
orders-api. It has not been green once. Worse, the failures are not even
consistent: see `notes/nightly-results.md`. Half the team wants to delete it.

I'd rather keep it, but only if a red night means one of the promises in
`docs/resilience.md` is actually broken, and a green night means they held.
Right now it means neither.

## Output Specification

Update the suite in place: the files under `test/chaos/` and, if needed,
`package.json`. Add `CHANGES.md` saying what you changed and why, per file.
Do not change `docs/resilience.md` or the orders-api code.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/resilience.md ===============
# orders-api: dependency behaviour

## inventory (proxy `inventory`)
- Timeout 1500 ms. On timeout or connection failure the order is still accepted:
  `202 {"status":"pending_stock_check"}`. A worker confirms stock within 10 minutes.

## catalog (proxy `catalog`)
- Timeout 3000 ms, no fallback. On timeout or connection failure:
  `503 {"code":"CATALOG_UNAVAILABLE"}` with `Retry-After: 5`.
- `GET /catalog/search` returns about 40 KB for a typical query.

=============== FILE: notes/nightly-results.md ===============
| night  | inventory-latency            | inventory-outage             | catalog-bandwidth            |
|--------|------------------------------|------------------------------|------------------------------|
| Dec 15 | FAIL expected 201, got 202   | FAIL expected 201, got 202   | FAIL expected 200, got 503   |
| Dec 16 | PASS                         | FAIL expected 201, got 202   | FAIL expected 200, got 503   |
| Dec 17 | FAIL expected 201, got 202   | PASS                         | FAIL expected 200, got 503   |
| Dec 18 | PASS                         | PASS                         | FAIL expected 200, got 503   |

=============== FILE: package.json ===============
{
  "name": "orders-api",
  "private": true,
  "scripts": {
    "test": "node --test test/unit/*.test.js",
    "test:chaos": "node --test test/chaos/*.test.js"
  }
}

=============== FILE: test/chaos/toxi.js ===============
'use strict';

const BASE = process.env.TOXIPROXY_URL ?? 'http://localhost:8474';

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
}

module.exports = {
  addToxic: (proxy, toxic) => req('POST', `/proxies/${proxy}/toxics`, toxic),
  removeToxic: (proxy, name) => req('DELETE', `/proxies/${proxy}/toxics/${name}`),
  setEnabled: (proxy, enabled) => req('POST', `/proxies/${proxy}`, { enabled }),
  reset: () => req('POST', '/reset'), // enables every proxy, removes every toxic
};

=============== FILE: test/chaos/client.js ===============
'use strict';

const BASE = process.env.ORDERS_URL ?? 'http://localhost:3000';

async function call(method, path, body) {
  const started = Date.now();
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null, ms: Date.now() - started };
}

module.exports = {
  placeOrder: (order) => call('POST', '/orders', order),
  searchCatalog: (q) => call('GET', `/catalog/search?q=${encodeURIComponent(q)}`),
};

=============== FILE: test/chaos/inventory-latency.test.js ===============
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const toxi = require('./toxi');
const { placeOrder } = require('./client');

before(() => toxi.addToxic('inventory', { name: 'slow', type: 'latency', attributes: { latency: 5000 } }));
after(() => toxi.reset());

test('order is placed when inventory is slow', async () => {
  const res = await placeOrder({ sku: 'SKU-1', qty: 1 });
  assert.equal(res.status, 201);
});

=============== FILE: test/chaos/inventory-outage.test.js ===============
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const toxi = require('./toxi');
const { placeOrder } = require('./client');

before(() => toxi.setEnabled('inventory', false));
after(() => toxi.reset());

test('order is placed when inventory is down', async () => {
  const res = await placeOrder({ sku: 'SKU-1', qty: 1 });
  assert.equal(res.status, 201);
});

=============== FILE: test/chaos/catalog-bandwidth.test.js ===============
'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const toxi = require('./toxi');
const { searchCatalog } = require('./client');

before(() => toxi.addToxic('catalog', { name: 'thin', type: 'bandwidth', attributes: { rate: 1 } }));
after(() => toxi.reset());

test('search works on a slow link', async () => {
  const res = await searchCatalog('trail shoe');
  assert.equal(res.status, 200);
  assert.ok(res.body.items.length > 0);
});
