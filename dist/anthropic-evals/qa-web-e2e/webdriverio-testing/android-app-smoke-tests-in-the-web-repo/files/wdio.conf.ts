import { browser } from '@wdio/globals';

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./test/**/*.e2e.ts'],
  maxInstances: 4,
  capabilities: [
    { browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } },
    { browserName: 'firefox', 'moz:firefoxOptions': { args: ['-headless'] } },
  ],
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3000',
  waitforTimeout: 10000,
  connectionRetryCount: 2,
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 60000 },
  reporters: ['spec', ['junit', { outputDir: 'reports/junit', outputFileFormat: (o) => `results-${o.cid}.xml` }]],
  afterTest: async (_test, _context, { passed }) => {
    if (!passed) await browser.saveScreenshot(`reports/screens/${Date.now()}.png`);
  },
};
