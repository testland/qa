import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://localhost:4100' },
  webServer: { command: 'npm run serve:fixtures', port: 4100, reuseExistingServer: true },
});
