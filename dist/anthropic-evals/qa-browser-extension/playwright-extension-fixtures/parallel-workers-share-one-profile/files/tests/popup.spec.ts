import { test, expect } from './fixtures';

test('saving twice shows two saves', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await page.getByRole('button', { name: 'Save this page' }).click();
  await page.getByRole('button', { name: 'Save this page' }).click();
  await expect(page.getByTestId('saved-count')).toHaveText('2');
});
