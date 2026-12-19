import { test, expect } from '@playwright/test';
import percySnapshot from '@percy/playwright';

test('invoice list shows overdue badge', async ({ page }) => {
  await page.goto('/invoices?status=overdue');
  await expect(page.getByRole('row', { name: /INV-20481/ })).toContainText('Overdue');
  await percySnapshot(page, 'Invoices - overdue filter');
});

test('invoice detail', async ({ page }) => {
  await page.goto('/invoices/INV-20481');
  await expect(page.getByRole('heading', { name: 'INV-20481' })).toBeVisible();
  await percySnapshot(page, 'Invoice detail - overdue');
});
