import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  retries: process.env.CI ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'e2e',
      grepInvert: /@prod/,
      use: { ...devices['Desktop Chrome'], baseURL: process.env.PREVIEW_URL },
    },
    {
      name: 'prod-smoke',
      grep: /@prod/,
      retries: 0,
      use: { ...devices['Desktop Chrome'], baseURL: 'https://shop.example.com' },
    },
  ],
});
