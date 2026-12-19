import { test, expect } from './fixtures';

test('popup shows the empty state on a fresh profile', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByRole('heading', { name: 'Shelfmark' })).toBeVisible();
  await expect(page.getByTestId('empty-state')).toHaveText('No bookmarks yet');
});

test('saving from the popup adds a row', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.getByLabel('URL').fill('https://example.com/article');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('listitem')).toHaveCount(1);
});
