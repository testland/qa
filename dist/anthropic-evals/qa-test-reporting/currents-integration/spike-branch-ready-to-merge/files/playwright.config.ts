import { defineConfig, devices } from '@playwright/test';
import { currentsReporter } from '@currents/playwright';

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  reporter: [currentsReporter()],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:4000',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
