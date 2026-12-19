import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  // Chrome refuses to share tests/.pw-profile between two browsers.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
});
