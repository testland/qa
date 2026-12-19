import { test, expect } from '@playwright/test';

test('a hotfix reaches a tab that is already open', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const before = await page.evaluate(() => navigator.serviceWorker.controller.scriptURL);

  // Ship the hotfix: serve a changed worker from now on.
  await context.route('**/sw.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace("VERSION = '41'", "VERSION = '42'");
    await route.fulfill({ response, body });
  });
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());

  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller.scriptURL))
    .not.toBe(before);
});
