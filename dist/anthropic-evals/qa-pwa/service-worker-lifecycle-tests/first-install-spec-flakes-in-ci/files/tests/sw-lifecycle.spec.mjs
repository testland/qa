import { test, expect } from '@playwright/test';

test('first visit installs and activates the worker', async ({ page }) => {
  await page.goto('/');
  const states = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('/sw.js');
    const worker = reg.installing;
    const seen = [worker.state];
    worker.addEventListener('statechange', () => seen.push(worker.state));
    await new Promise((r) => setTimeout(r, 1500));
    return seen;
  });
  expect(states).toEqual(['installing', 'installed', 'activating', 'activated']);
});

test('worker controls the page after the first visit', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(1000);
  const state = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg.active) return reg.active.state;
    if (reg.waiting) return 'waiting';
    return 'installing';
  });
  expect(state).toBe('activated');
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
});
