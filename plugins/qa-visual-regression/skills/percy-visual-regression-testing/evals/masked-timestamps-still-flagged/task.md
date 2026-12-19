# Account page snapshots flagged on every build despite the masks

## Problem Description

The account area has three Percy snapshots and every single build flags
changes on all three, so reviewers approve them without looking. Last week
that is how a broken "Delete account" button got approved.

The noisy parts are always the same: the "Last sign-in ..." line, the
relative times in the activity feed ("2 hours ago"), and the "Recommended for
you" strip, which the server shuffles on every request. `docs/percy-noise.md`
is a tally from the last ten builds.

Whoever wrote `tests/visual/account.spec.ts` clearly expected the options in
the `percySnapshot` calls to take care of exactly those parts. A teammate's
take:

> The masks are there, so Percy must be ignoring them on its side. Let's lower
> the diff sensitivity for this project and live with it.

Separately, the file starts with a token guard because someone said Percy
crashes locally without one. Since then nobody runs these tests locally, and
the account functional assertions in the same file (balance, plan name,
delete-button state) only ever run in CI.

## Output Specification

- Change `tests/visual/account.spec.ts` (and `.percy.yml` if you want) so
  that these three snapshots stop flagging the noisy parts and still flag a
  change to anything else on the page.
- Decide what to do with the token guard and do it.
- Write `docs/percy-account-noise.md`: why the existing options did nothing,
  what replaces them, your answer to the teammate, and what happens when the
  file runs with no Percy token.

## Input Files

Extract the following files before beginning.

=============== FILE: tests/visual/account.spec.ts ===============
import { test, expect } from '@playwright/test';
import percySnapshot from '@percy/playwright';

test.skip(!process.env.PERCY_TOKEN, 'Percy token not set');

test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('visual-bot@example.test');
  await page.getByLabel('Password').fill(process.env.VISUAL_BOT_PASSWORD ?? 'local-only');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL('/account');
});

test('account overview', async ({ page }) => {
  await expect(page.getByTestId('plan-name')).toHaveText('Team (annual)');
  await expect(page.getByTestId('balance')).toHaveText('$0.00');
  await percySnapshot(page, 'Account - overview', {
    mask: [page.getByTestId('last-login'), page.getByTestId('recommended')],
    animations: 'disabled',
  });
});

test('activity feed', async ({ page }) => {
  await page.getByRole('link', { name: 'Activity' }).click();
  await expect(page.getByRole('list', { name: 'Recent activity' })).toBeVisible();
  await percySnapshot(page, 'Account - activity', {
    mask: [page.locator('.activity-time')],
    maxDiffPixels: 200,
  });
});

test('danger zone', async ({ page }) => {
  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByRole('button', { name: 'Delete account' })).toBeEnabled();
  await percySnapshot(page, 'Account - danger zone', {
    mask: [page.getByTestId('last-login')],
  });
});

=============== FILE: .percy.yml ===============
version: 2
snapshot:
  widths: [375, 1280]

=============== FILE: src/account/AccountHeader.tsx ===============
export function AccountHeader({ user, lastLogin }: Props) {
  return (
    <header className="account-header">
      <h1>{user.displayName}</h1>
      <time data-testid="last-login" dateTime={lastLogin.toISOString()}>
        Last sign-in {formatRelative(lastLogin)}
      </time>
    </header>
  );
}

=============== FILE: src/account/ActivityItem.tsx ===============
export function ActivityItem({ event }: Props) {
  return (
    <li className="activity-item">
      <span className="activity-text">{event.summary}</span>
      <time className="activity-time" dateTime={event.at}>{formatRelative(new Date(event.at))}</time>
    </li>
  );
}

=============== FILE: .github/workflows/visual.yml ===============
name: visual
on: pull_request
jobs:
  percy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci && npx playwright install --with-deps chromium
      - env:
          PERCY_TOKEN: ${{ secrets.PERCY_TOKEN }}
          VISUAL_BOT_PASSWORD: ${{ secrets.VISUAL_BOT_PASSWORD }}
        run: npx percy exec -- npx playwright test tests/visual

=============== FILE: docs/percy-noise.md ===============
# Percy builds 1402-1411, account snapshots

| Snapshot | Builds with changes | Highlighted area every time |
|----------|--------------------:|-----------------------------|
| Account - overview | 10 / 10 | "Last sign-in ..." line; "Recommended for you" strip |
| Account - activity | 10 / 10 | right-hand column of the feed (relative times) |
| Account - danger zone | 10 / 10 | "Last sign-in ..." line |

Build 1409 also changed the "Delete account" button from red to grey on the
danger zone snapshot. It was approved with the rest.
