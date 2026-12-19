import { test, expect } from './fixtures';

// Only passes on a clean profile.
test.skip('opens the welcome page on first install', async ({ context, extensionId }) => {
  const welcome = await context.waitForEvent('page');
  expect(welcome.url()).toBe(`chrome-extension://${extensionId}/welcome.html`);
});
