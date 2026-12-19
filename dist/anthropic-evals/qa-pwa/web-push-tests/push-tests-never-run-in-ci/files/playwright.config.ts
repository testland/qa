import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'npm run preview', port: 4173 },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
