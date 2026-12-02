# Health verdict on the orders API test suite before the rework budget call

## Problem Description

Platform is deciding next week whether to fund a test rework for the orders
API next quarter, and they want one health verdict on its suite rather than a
discussion. Nobody has looked at the suite as a whole since we split the tests
into `test/unit`, `test/integration` and `test/e2e` two years ago.

What we have:

- `inventory/test-files.tsv`: every test file with the modules it imports,
  produced by our inventory script.
- `docs/testing.md`: the mix we agreed when we split the folders.

CI only keeps job logs for seven days and nobody has ever exported them, so we
have no run history and no record of which failures were real.

## Output Specification

Write `audit/suite-health.md` with the verdict, the numbers behind it, and
what Platform should take away from it. Do not change anything under
`inventory/` or `docs/`.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/testing.md ===============
# Testing at orders-api

Agreed mix, by number of test files: 60% unit, 25% integration, 15% end-to-end.

Run everything with `npm test`. End-to-end specs need `BASE_URL` pointing at a
deployed environment.

=============== FILE: inventory/test-files.tsv ===============
path	imports
test/unit/money.test.js	node:test, ../../src/money
test/unit/vat.test.js	node:test, ../../src/vat
test/unit/cart-math.test.js	node:test, ../../src/cart/math
test/unit/coupon-rules.test.js	node:test, ../../src/coupons/rules
test/unit/slug.test.js	node:test, ../../src/util/slug
test/unit/pagination.test.js	node:test, ../../src/util/pagination
test/unit/order-state.test.js	node:test, ../../src/orders/state
test/unit/address-format.test.js	node:test, ../../src/util/address
test/unit/order-repo.test.js	node:test, pg, ../../src/orders/repo
test/unit/coupon-repo.test.js	node:test, pg, ../../src/coupons/repo
test/unit/inventory-sync.test.js	node:test, @testcontainers/postgresql, ../../src/inventory/sync
test/unit/refund-queue.test.js	node:test, amqplib, ../../src/refunds/queue
test/unit/price-cache.test.js	node:test, ioredis, ../../src/pricing/cache
test/integration/orders-service.test.js	node:test, pg, ../../src/orders/service
test/integration/payments-webhook.test.js	node:test, nock, ../../src/payments/webhook
test/integration/search-index.test.js	node:test, @elastic/elasticsearch, ../../src/search/index
test/integration/coupon-contract.test.js	node:test, @pact-foundation/pact, ../../src/coupons/client
test/e2e/checkout.e2e.test.js	@playwright/test
test/e2e/cart.e2e.test.js	@playwright/test
test/e2e/account.e2e.test.js	@playwright/test
test/e2e/returns.e2e.test.js	@playwright/test
test/e2e/search.e2e.test.js	@playwright/test
test/e2e/wishlist.e2e.test.js	@playwright/test
test/e2e/coupons.e2e.test.js	@playwright/test
test/e2e/guest-checkout.e2e.test.js	@playwright/test
test/e2e/address-book.e2e.test.js	@playwright/test
test/e2e/checkout-seeded.e2e.test.js	@playwright/test, pg
