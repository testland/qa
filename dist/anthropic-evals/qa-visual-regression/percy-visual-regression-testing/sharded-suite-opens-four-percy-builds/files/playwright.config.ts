import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL: 'http://127.0.0.1:4100', trace: 'on-first-retry' },
  webServer: { command: 'npm run start:test', url: 'http://127.0.0.1:4100' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
