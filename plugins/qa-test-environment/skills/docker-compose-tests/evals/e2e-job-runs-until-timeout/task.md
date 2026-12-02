# E2E job runs until the six-hour limit after the tests finish

## Problem Description

The `e2e` workflow builds the shop and runs the browser tests in containers
from `compose.test.yaml` on our self-hosted build host. Two problems:

1. The `e2e` container prints its summary (`41 passed`, or `38 passed, 3
   failed`) after about four minutes, but the job keeps running until GitHub
   kills it at six hours. So every run ends red, whether the tests passed or
   not, and the runner is blocked all that time.
2. `seeds a returning customer` passes on a freshly provisioned build host and
   then fails on every later run there with
   `duplicate key value violates unique constraint "customers_email_key"`.

We want the job to finish when the tests finish, be green exactly when the
tests pass, and give every run the same starting point.

## Output Specification

- Fix `.github/workflows/e2e.yml` and, if needed, `compose.test.yaml`.
- Keep the services, healthchecks and the e2e command.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/e2e.yml ===============
name: e2e
on: [pull_request]

jobs:
  e2e:
    runs-on: [self-hosted, linux, docker]
    env:
      PG_PASSWORD: ${{ secrets.TEST_PG_PASSWORD }}
    steps:
      - uses: actions/checkout@v5
      - name: Run e2e
        run: docker compose -f compose.test.yaml up --build
      - name: Tear down
        run: docker compose -f compose.test.yaml down

=============== FILE: compose.test.yaml ===============
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${PG_PASSWORD:?set PG_PASSWORD}
      POSTGRES_DB: shop_test
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d shop_test"]
      interval: 2s
      timeout: 3s
      retries: 30

  app:
    build:
      context: .
      target: test
    environment:
      DATABASE_URL: postgres://postgres:${PG_PASSWORD}@db:5432/shop_test
    depends_on:
      db:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
      interval: 2s
      timeout: 3s
      retries: 30
      start_period: 10s

  e2e:
    build: ./e2e
    environment:
      BASE_URL: http://app:3000
    depends_on:
      app:
        condition: service_healthy
    command: npx playwright test

volumes:
  pgdata:

=============== FILE: e2e/tests/returning-customer.spec.js ===============
const { test, expect } = require('@playwright/test');

test('seeds a returning customer', async ({ request, page }) => {
  const res = await request.post('/api/test-support/customers', {
    data: { email: 'returning.customer@example.test', name: 'Returning Customer', orders: 3 },
  });
  expect(res.status()).toBe(201);

  await page.goto('/login?as=returning.customer@example.test');
  await expect(page.getByText('Welcome back')).toBeVisible();
});
