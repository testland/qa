import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global-setup.ts',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [['junit', { outputFile: 'results/junit.xml' }], ['html', { open: 'never' }]],
  use: { baseURL: process.env.BASE_URL, trace: 'on-first-retry' },
});
