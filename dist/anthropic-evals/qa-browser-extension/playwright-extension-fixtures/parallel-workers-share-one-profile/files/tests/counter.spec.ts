import { test, expect } from './fixtures';

test('popup counter starts at zero and increments', async ({ page, extensionId }) => {
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  await expect(page.getByTestId('saved-count')).toHaveText('0');
  await page.getByRole('button', { name: 'Save this page' }).click();
  await expect(page.getByTestId('saved-count')).toHaveText('1');
});
