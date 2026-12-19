import { test, expect } from '@playwright/test';

const VAPID_PUBLIC_KEY =
  'BOsCA3O5K18BeyFK2iwu6dTng13ylGMfOx2ZaLFsmfe49vJoK7tsfzcGecX9HCGUDapbXrADanxKJSTXSLyjiuA';

test('subscribe and unsubscribe', async ({ page }) => {
  await page.goto('/');
  const sub = await page.evaluate(async (key) => {
    const reg = await navigator.serviceWorker.ready;
    const s = await reg.pushManager.subscribe({ applicationServerKey: key });
    return s.toJSON();
  }, VAPID_PUBLIC_KEY);

  expect(sub.endpoint).toContain('fcm.googleapis.com');
  expect(sub.expirationTime).toBeGreaterThan(Date.now());
  expect(sub.keys?.p256dh).toBeTruthy();
  expect(sub.keys?.auth).toBeTruthy();

  const gone = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    await (await reg.pushManager.getSubscription())?.unsubscribe();
    return (await reg.pushManager.getSubscription()) === null;
  });
  expect(gone).toBe(true);
});
