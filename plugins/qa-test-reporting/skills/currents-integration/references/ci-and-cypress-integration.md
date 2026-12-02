# Currents CI wiring and the Cypress integration

Deep reference for the currents-integration SKILL.md. Consult when wiring
Currents into GitHub Actions, recording main alongside PR runs, or
setting up the Cypress sister integration.

## CI integration

```yaml
# .github/workflows/e2e.yml
name: e2e
on:
  pull_request:
  push:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npx playwright install --with-deps

      - name: Run tests with Currents
        env:
          CURRENTS_RECORD_KEY: ${{ secrets.CURRENTS_RECORD_KEY }}
        # Reporter registered in playwright.config.ts; with no reporter
        # in the config, run `npx pwc` instead (it injects the reporter).
        run: npx playwright test

      - name: Upload Playwright HTML report (fallback)
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
          retention-days: 7
```

`if: always()` on the artifact upload preserves the local report even when
the Currents stream succeeds - useful when the dashboard is unreachable.

## Record main and PR runs

Currents' Test Explorer computes flakiness rate, duration and their
trends over whatever recordings its filters select, and it can filter
by Git branch; presets can be limited to the main branch set in Project
Settings ([currents-tests-explorer][tex]). For those views to mean
anything:

- **Main**: every push to main records a run, so the main-branch view
  has a continuous series to trend.
- **PR**: every PR push records a run, so a PR's failures and flakes
  can be read next to main's by switching the branch filter.

Set the CI workflow's branch + PR triggers (the CI integration example above)
to record both.

[tex]: https://docs.currents.dev/dashboard/test-suite-performance-explorer/tests-explorer

## Cypress shape (sister integration)

Per [currents-cypress-quickstart][ccy], the Cypress integration uses the
`cypress-cloud` package rather than `@currents/playwright`:

```bash
npm install cypress cypress-cloud
```

`currents.config.js` in the project root holds `projectId` and
`recordKey` (read the key from the environment rather than committing it):

```javascript
// currents.config.js
module.exports = {
  projectId: "your-project-id",
  recordKey: process.env.CURRENTS_RECORD_KEY,
};
```

Then in `cypress.config.ts`:

```typescript
import { defineConfig } from 'cypress';
import { cloudPlugin } from 'cypress-cloud/plugin';

export default defineConfig({
  e2e: {
    setupNodeEvents(on, config) {
      return cloudPlugin(on, config);
    },
  },
});
```

Run via `npx cypress-cloud run --parallel --record --ci-build-id <id>`
([currents-cypress-quickstart][ccy]).

[ccy]: https://docs.currents.dev/getting-started/other-frameworks/cypress/you-first-cypress-run
