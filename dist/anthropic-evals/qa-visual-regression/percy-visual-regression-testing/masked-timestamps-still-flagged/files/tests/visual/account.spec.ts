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
