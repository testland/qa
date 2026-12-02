# Fixture recipes - auth, page object, DB, feature flags

[pw-fix]: https://playwright.dev/docs/test-fixtures
[pw-auth]: https://playwright.dev/docs/auth
[pw-workerinfo]: https://playwright.dev/docs/api/class-workerinfo
[pw-fixtures-src]: https://github.com/microsoft/playwright/blob/main/packages/playwright/src/common/fixtures.ts

## Auth fixture (`storageState` per worker)

Per [pw-auth][pw-auth], the storageState pattern signs in once and
reuses cookies + localStorage across tests. The built-in
`storageState` option is test-scoped; overriding it with
`{ scope: 'worker' }` is a load error ("Fixture "storageState" has
already been registered as a { scope: 'test' } fixture",
[pw-fixtures-src][pw-fixtures-src]). So a worker fixture logs in and the
test-scoped option reads its file, as in [pw-auth][pw-auth]'s
one-account-per-worker recipe:

```typescript
// fixtures/auth.ts
import { test as base } from '@playwright/test';
import path from 'node:path';

type AuthWorkerFixtures = {
  workerStorageState: string;
};

export const test = base.extend<{}, AuthWorkerFixtures>({
  // Test-scoped built-in option: every test reads its worker's file.
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  workerStorageState: [async ({ browser }, use, workerInfo) => {
    const username = `user${workerInfo.parallelIndex}`;
    const fileName = path.resolve(`playwright/.auth/${username}.json`);

    const page = await browser.newPage({ storageState: undefined });
    await page.goto('/login');
    await page.getByLabel('Email').fill(`${username}@example.com`);
    await page.getByLabel('Password').fill('test-password');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL('/dashboard');

    await page.context().storageState({ path: fileName });
    await page.close();

    await use(fileName);
  }, { scope: 'worker' }],
});
```

Per [pw-auth][pw-auth], the storageState pattern uses
`await page.context().storageState({ path: authFile });` to write
the cookie/localStorage snapshot, and tests pick it up via
`storageState: 'playwright/.auth/user.json'` on the test or project.

For accounts that exist per worker slot (`user0`..`userN-1`), use
`workerInfo.parallelIndex`: it runs from 0 to `workers - 1` and a
restarted worker keeps it, while `workerIndex` changes on restart
([pw-workerinfo][pw-workerinfo]); [pw-auth][pw-auth]'s per-worker recipe
uses `parallelIndex`. For resources the fixture creates itself (a new
account, a database name), `workerInfo.workerIndex` also works; per
[pw-fix][pw-fix]: "To generate unique accounts, we'll use the
workerInfo.workerIndex that is available to any test or fixture."

### Use it in specs

```typescript
// tests/dashboard.spec.ts
import { test, expect } from './fixtures/auth';

// No test.use needed: this `test` already feeds storageState per worker.

test('shows the user dashboard', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('heading')).toContainText('Welcome');
});
```

For a single shared account (tests that don't modify server-side
state, per [pw-auth][pw-auth]), set the saved file globally in
`playwright.config.ts` instead:

```typescript
projects: [
  {
    name: 'authenticated',
    use: { storageState: 'playwright/.auth/user.json' },
  },
],
```

## Page Object fixture (test-scoped)

Page objects encapsulate per-page selectors and behaviors. The
canonical example from [pw-fix][pw-fix]:

```typescript
const test = base.extend<{ todoPage: TodoPage }>({
  todoPage: async ({ page }, use) => {
    const todoPage = new TodoPage(page);
    await todoPage.goto();
    await use(todoPage);
    await todoPage.removeAll();
  },
});
```

The `use()` call demarcates setup vs teardown: code before is setup,
code after is teardown. The teardown runs even if the test fails.

## DB fixture (per-test snapshot/restore)

```typescript
// fixtures/db.ts
import { test as base } from './auth';
import { execSync } from 'node:child_process';

type DbFixtures = {
  cleanDb: void;
};

export const test = base.extend<DbFixtures>({
  cleanDb: [async ({}, use) => {
    execSync('bash scripts/restore-test-db.sh', { stdio: 'inherit' });
    await use();
    // No teardown - next test runs `restore` itself.
  }, { auto: true }],
});
```

Per [pw-fix][pw-fix], `{ auto: true }` makes a fixture run for every
test even if the test doesn't list it in its parameters - the right
choice for cross-cutting state like DB reset.

The shell script delegates to a database snapshot/restore in
restore mode.

## Feature-flag fixture (composes with feature-flag-test-harness)

```typescript
// fixtures/flags.ts
import { test as base } from './db';
import { OpenFeature, InMemoryProvider } from '@openfeature/server-sdk';

type FlagFixtures = {
  flags: (overrides: Record<string, unknown>) => Promise<void>;
};

export const test = base.extend<FlagFixtures>({
  flags: async ({}, use) => {
    const setFlags = async (overrides: Record<string, unknown>) => {
      const provider = new InMemoryProvider(buildVariants(overrides));
      await OpenFeature.setProviderAndWait(provider);
    };
    await use(setFlags);
    // Teardown: restore an empty provider so the next test starts clean.
    await OpenFeature.setProviderAndWait(new InMemoryProvider({}));
  },
});

function buildVariants(overrides: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(overrides).map(([k, v]) => [k, {
      defaultVariant: 'configured',
      variants: { configured: v },
      disabled: false,
    }]),
  );
}
```

A test that needs a flag picks the value:

```typescript
test('shows new checkout when flag is on', async ({ page, flags }) => {
  await flags({ new_checkout: true });
  await page.goto('/checkout');
  await expect(page.getByTestId('new-checkout-banner')).toBeVisible();
});
```

For the matrix harness pattern (one shard per combo), see
`feature-flag-test-harness`.
