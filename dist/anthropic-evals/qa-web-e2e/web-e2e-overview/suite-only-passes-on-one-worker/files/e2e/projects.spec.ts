import { test, expect } from '@playwright/test';
import { login } from './helpers';

test.beforeEach(async ({ page }) => { await login(page); });

test('create project', async ({ page }) => {
  await page.goto('/projects/new');
  await page.getByLabel('Name').fill('Q3 Roadmap');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Q3 Roadmap' })).toBeVisible();
});

test('rename project', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('link', { name: 'Q3 Roadmap' }).click();
  await page.getByRole('button', { name: 'Rename' }).click();
  await page.getByLabel('Name').fill('Q3 Plan');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { name: 'Q3 Plan' })).toBeVisible();
});

test('archive project', async ({ page }) => {
  await page.goto('/projects');
  await page.getByRole('link', { name: 'Q3 Plan' }).click();
  await page.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByText('Project archived')).toBeVisible();
});
