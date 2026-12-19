export default {
  testDir: 'tests',
  workers: 1,
  use: { baseURL: 'http://localhost:4173', browserName: 'chromium' },
  webServer: { command: 'node tests/server.mjs', port: 4173 },
};
