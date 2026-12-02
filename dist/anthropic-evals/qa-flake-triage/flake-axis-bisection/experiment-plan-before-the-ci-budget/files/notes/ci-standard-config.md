Standard CI configuration for the E2E suite:

- runner image `ci-node22:2026-11-18`, 4 vCPU
- `npx playwright test --project=chromium` (whole suite, file order)
- workers: 2, retries: 2, viewport 1280x720
- the suite runs against the ephemeral staging stack the job brings up
