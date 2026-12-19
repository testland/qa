import { test, expect } from '@playwright/test';
import { deploy, swVersion } from './helpers.mjs';

test.beforeEach(async ({ request }) => { await deploy(request, 1); });

test('users get the new version after a deploy', async ({ page, request }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  expect(await swVersion(page)).toBe(1);

  await deploy(request, 2);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await page.reload();

  expect(await swVersion(page)).toBe(2); // fails: still 1
});
