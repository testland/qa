import { test, expect } from '@playwright/test';
import { labelHtml } from '../src/labels/export-label';

const shipment = {
  tracking: '1RG 4471 0093 2215',
  name: 'Receiving Dept, Harbor Supply Co.',
  address: ['18 Quarry Lane', 'Unit 4', 'Portsmouth NH 03801'],
};

test('ridgeline label renders the tracking number', async ({ page }) => {
  await page.setContent(labelHtml('ridgeline', shipment));
  await expect(page.locator('.tracking')).toHaveText('1RG 4471 0093 2215');
});
