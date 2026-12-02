import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['junit', { outputFile: 'results/junit.xml' }]],
  use: { baseURL: process.env.BASE_URL ?? 'http://localhost:3000' },
  projects: [
    { name: 'blocking', use: { ...devices['Desktop Chrome'] }, grepInvert: /@quarantine/ },
    { name: 'quarantine', use: { ...devices['Desktop Chrome'] }, grep: /@quarantine/ },
  ],
});
