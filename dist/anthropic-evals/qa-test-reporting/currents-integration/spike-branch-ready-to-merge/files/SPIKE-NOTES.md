# Currents spike

- `npm i -D @currents/playwright`, added currents.config.ts, swapped the
  reporter in playwright.config.ts. Ran `npx playwright test` locally and the
  run showed up on the dashboard within seconds.
- Key is in currents.config.ts for now so it just works when you run it.
- TODO CI. I think we can drop the playwright-report upload from the workflow
  now, the dashboard has everything and the artifact is ~300 MB per run.
