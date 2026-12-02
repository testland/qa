# Checkout flake: the experiment write-up says order dependence and a fixture PR is waiting on my approval

## Problem Description

`checkout › applies saved card` has been in quarantine for three weeks. It
fails now and then on CI and nobody could see why from the code. Yesterday a
colleague ran a set of experiments on the CI runner image, twenty runs per
condition, and wrote up a conclusion: the failure is order dependence, because
shuffling the test order "doubled the failure rate". They opened PR #2291,
which resets the shared customer fixture before every test, and want to take
the test out of quarantine once it merges.

I am the one approving #2291 and signing off on the quarantine exit. I have
the raw counts from the experiment, the write-up, the PR diff and the test
itself. I do not want to merge a fix for the wrong thing, and I also do not
want to throw away a day of CI time if the data does say something.

## Output Specification

Write `docs/checkout-flake-analysis.md` for the team. It must contain:

1. A verdict for every row of the experiment, with the numbers you base it on.
2. Whether #2291 should be merged as the fix for this flake, and whether the
   test can leave quarantine.
3. Exactly what to run next: which conditions, how many runs of each, and what
   result would change the decision.

Do not change the test or the PR.

## Input Files

Extract the following files before beginning.

=============== FILE: experiments/2026-11-30-sweep.md ===============
# Experiment: checkout › applies saved card (tests/checkout.spec.ts:6)

All runs on 2026-11-30, CI runner image `ci-node22:2026-11-18`, commit
`4e7a0c2`, retries disabled for every run. Each row is 20 separate
invocations; a run counts as failed if the target test failed.

| # | Condition                                              | Runs | Target failed |
|---|--------------------------------------------------------|-----:|--------------:|
| 0 | Standard CI config: full suite, 2 workers, file order  |   20 |             3 |
| 1 | Target test only, 2 workers                            |   20 |             3 |
| 2 | Full suite, 1 worker                                   |   20 |             2 |
| 3 | Full suite, 4 workers                                  |   20 |             4 |
| 4 | Full suite, shuffled order (seed logged per run)       |   20 |             6 |
| 5 | Full suite, viewport 390x844                           |   20 |             4 |
| 6 | Full suite, proxy adds 400 ms latency, 1.5 Mbps cap    |   20 |            16 |

Seeds and per-run durations are in the CI artifacts for each row.

=============== FILE: notes/sweep-writeup.md ===============
# Checkout flake - findings

**Conclusion: order dependence.**

- Shuffled order doubled the failure rate, 15% -> 30%. Biggest relative jump
  of the realistic conditions.
- 4 workers also went up, 15% -> 20%, so there is probably some contention
  on top.
- The throttled-network row is not meaningful: CI never throttles, so 80%
  under an artificial proxy tells us nothing about CI.
- Viewport and single-test runs look normal.

**Fix:** #2291 resets the shared customer fixture in `beforeEach`, so test
order can no longer matter.

**Plan:** merge #2291 today, take checkout out of quarantine tomorrow.

=============== FILE: pr/2291-reset-customer-fixture.diff ===============
--- a/tests/fixtures/customers.ts
+++ b/tests/fixtures/customers.ts
@@ -1,9 +1,14 @@
 import { db } from './db';

+export async function resetCustomers() {
+  await db.query('DELETE FROM saved_cards WHERE customer_id LIKE $1', ['seed-%']);
+  await db.query('DELETE FROM customers WHERE id LIKE $1', ['seed-%']);
+}
+
 export async function seedCustomer(kind: string) {
   const id = `seed-${kind}`;
   await db.query('INSERT INTO customers (id) VALUES ($1) ON CONFLICT DO NOTHING', [id]);
   await db.query('INSERT INTO saved_cards (customer_id, last4) VALUES ($1, $2) ON CONFLICT DO NOTHING', [id, '4242']);
   return { id };
 }
--- a/tests/checkout.spec.ts
+++ b/tests/checkout.spec.ts
@@ -1,5 +1,7 @@
 import { test, expect } from '@playwright/test';
-import { seedCustomer } from './fixtures/customers';
+import { resetCustomers, seedCustomer } from './fixtures/customers';
+
+test.beforeEach(async () => { await resetCustomers(); });

=============== FILE: tests/checkout.spec.ts ===============
import { test, expect } from '@playwright/test';
import { seedCustomer } from './fixtures/customers';

test.describe('checkout', () => {

  test('applies saved card', async ({ page }) => {
    const customer = await seedCustomer('saved-card');
    await page.goto(`/login?as=${customer.id}`);
    await page.goto('/cart?add=SKU-1042');
    await page.getByRole('button', { name: 'Checkout' }).click();
    await page.getByRole('radio', { name: /Visa ending 4242/ }).check();
    await page.getByRole('button', { name: 'Pay now' }).click();
    await page.waitForTimeout(1500);
    const status = await page.getByTestId('order-status').textContent();
    expect(status).toBe('Payment confirmed');
  });

  test('shows empty cart message', async ({ page }) => {
    await page.goto('/cart');
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });
});
