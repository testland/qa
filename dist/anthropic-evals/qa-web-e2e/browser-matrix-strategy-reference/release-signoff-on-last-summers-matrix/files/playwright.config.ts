import { defineConfig, devices } from '@playwright/test';

const perPr = ['chrome', 'chrome-prev', 'edge', 'firefox', 'safari', 'brave', 'opera', 'firefox-esr'];

export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 1 : 0,
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'] } },
    { name: 'chrome-prev', use: { ...devices['Desktop Chrome'], channel: 'chrome-beta' } },
    { name: 'edge', use: { ...devices['Desktop Edge'], channel: 'msedge' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    { name: 'brave', use: { ...devices['Desktop Chrome'] } },
    { name: 'opera', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox-esr', use: { ...devices['Desktop Firefox'] } },
    // nightly only (CI passes --project=iphone --project=android)
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
  ],
  metadata: { perPr },
});
