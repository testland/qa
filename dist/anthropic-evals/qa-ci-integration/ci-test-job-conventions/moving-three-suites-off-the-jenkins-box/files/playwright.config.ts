import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: process.env.CI ? [['blob']] : [['html', { open: 'never' }]],
  use: { baseURL: 'http://localhost:3000' },
  webServer: { command: 'npm run start:e2e', url: 'http://localhost:3000' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
