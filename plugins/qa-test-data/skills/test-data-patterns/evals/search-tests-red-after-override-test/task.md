# Search tests fail since the price-override test was added

## Problem Description

Yesterday we added a test for the new price-override feature to
`test/pricing.test.js`. Since then the two `search` tests fail on every run,
yet each of them passes on its own:

```
node --test --test-name-pattern="on-sale lists"   # passes
npm test                                           # 2 failing
```

The catalog is loaded once per test process through
`test/support/catalog.js`; in CI it is the nightly export and takes about four
seconds to parse, so loading it per test is not an option (we will have a few
hundred of these tests by spring).

Fix the suite, and make sure the next test written like the override one
cannot quietly break unrelated tests again.

## Output Specification

- `npm test` passes, with every existing test and assertion kept, including
  the override test's two checks (discounted price and the `on-sale` tag).
- Do not change anything under `src/` or `data/`.
- The catalog is still parsed at most once per test process.
- Change whatever you need under `test/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-pricing",
  "version": "2.3.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/catalog.js ===============
'use strict';

const fs = require('node:fs');
const path = require('node:path');

// In CI CATALOG_PATH points at the nightly catalog export (about 40 MB);
// parsing and indexing it takes roughly 4 s, so the suite loads it once.
function loadCatalog(file = process.env.CATALOG_PATH || path.join(__dirname, '..', 'data', 'catalog.json')) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

module.exports = { loadCatalog };

=============== FILE: src/pricing.js ===============
'use strict';

// The request handler always passes its own copy of the product, so this
// updates it in place.
function applyOverride(product, override) {
  const discounted = Math.round((product.price * (100 - override.percentOff)) / 100);
  product.price = Math.max(discounted, override.floor ?? 1);
  if (!product.tags.includes('on-sale')) product.tags.push('on-sale');
  return product;
}

function cartTotal(catalog, lines) {
  return lines.reduce((sum, { sku, qty }) => {
    const product = catalog.find((p) => p.sku === sku);
    return sum + product.price * qty;
  }, 0);
}

function byTag(catalog, tag) {
  return catalog.filter((p) => p.tags.includes(tag));
}

module.exports = { applyOverride, cartTotal, byTag };

=============== FILE: data/catalog.json ===============
[
  { "sku": "KB-101", "name": "Mechanical keyboard", "price": 4999, "currency": "GBP", "tags": ["peripherals"] },
  { "sku": "MS-220", "name": "Wireless mouse", "price": 1999, "currency": "GBP", "tags": ["peripherals", "on-sale"] },
  { "sku": "MN-270", "name": "27-inch monitor", "price": 18900, "currency": "GBP", "tags": ["displays"] },
  { "sku": "CB-010", "name": "USB-C cable", "price": 799, "currency": "GBP", "tags": ["cables"] }
]

=============== FILE: test/support/catalog.js ===============
'use strict';

const { loadCatalog } = require('../../src/catalog');

let cached;

// Loaded once per test process; every test in the file shares it.
function sharedCatalog() {
  if (!cached) cached = loadCatalog();
  return cached;
}

module.exports = { sharedCatalog };

=============== FILE: test/pricing.test.js ===============
'use strict';

const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { applyOverride, cartTotal, byTag } = require('../src/pricing');
const { sharedCatalog } = require('./support/catalog');

const catalog = sharedCatalog();

describe('cart totals', () => {
  test('single line uses the catalog price', () => {
    assert.equal(cartTotal(catalog, [{ sku: 'KB-101', qty: 1 }]), 4999);
  });

  test('mixed lines add up', () => {
    assert.equal(cartTotal(catalog, [{ sku: 'MS-220', qty: 2 }, { sku: 'CB-010', qty: 3 }]), 6395);
  });
});

// Added yesterday with the price-override feature.
describe('price overrides', () => {
  test('applies the percentage and tags the product', () => {
    const keyboard = catalog.find((p) => p.sku === 'KB-101');
    applyOverride(keyboard, { percentOff: 20 });
    assert.equal(keyboard.price, 3999);
    assert.ok(keyboard.tags.includes('on-sale'));
  });
});

describe('search', () => {
  test('on-sale lists only the clearance mouse', () => {
    assert.deepEqual(byTag(catalog, 'on-sale').map((p) => p.sku), ['MS-220']);
  });

  test('peripherals bundle total', () => {
    assert.equal(cartTotal(catalog, byTag(catalog, 'peripherals').map((p) => ({ sku: p.sku, qty: 1 }))), 6998);
  });
});

