# Integration matrix breaks since the build host runs three runner agents

## Problem Description

Our integration tests start the stack from `compose.test.yaml` and run one
suite per matrix job. Until last week the build host had a single self-hosted
runner agent. We added two more agents on the same host to cut queue time;
all three share the host's Docker daemon, and each agent checks the repo out
into its own work directory (`_work/storefront/storefront` under each agent's
home).

Since then the `integration` workflow fails in several ways, never the same
job twice:

- `Bind for 0.0.0.0:5432 failed: port is already allocated`
- the `billing` suite finding orders it never created
- `connection terminated unexpectedly` halfway through a suite, at about the
  time another job on the host finishes

Two PRs pushed at the same time make it worse. We want the three agents (and
more later) to run any mix of suites and PRs concurrently.

## Output Specification

- Change `compose.test.yaml` and `.github/workflows/integration.yml` so any
  number of these jobs can run at the same time on one Docker host without
  interfering.
- Keep the three suites, the healthchecks, and the `if: always()` teardown.
- The suites must still be able to reach Postgres, Redis and the API.
- You may add a service to the compose file if you need one.

## Input Files

Extract the following files before beginning.

=============== FILE: compose.test.yaml ===============
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${PG_PASSWORD:?set PG_PASSWORD}
      POSTGRES_DB: app_test
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres -d app_test"]
      interval: 2s
      timeout: 3s
      retries: 30

  cache:
    image: redis:7
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 2s
      timeout: 3s
      retries: 30

  api:
    build: .
    environment:
      DATABASE_URL: postgres://postgres:${PG_PASSWORD}@db:5432/app_test
      REDIS_URL: redis://cache:6379/0
    ports:
      - "3000:3000"
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
      interval: 2s
      timeout: 3s
      retries: 30
      start_period: 10s

=============== FILE: .github/workflows/integration.yml ===============
name: integration
on: [pull_request]

jobs:
  integration:
    runs-on: [self-hosted, linux, docker]
    strategy:
      fail-fast: false
      matrix:
        suite: [orders, billing, search]
    env:
      PG_PASSWORD: ${{ secrets.TEST_PG_PASSWORD }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - name: Start stack
        run: docker compose -f compose.test.yaml up -d --build --wait --wait-timeout 180
      - name: Run suite
        run: npm run test:integration -- --suite ${{ matrix.suite }}
        env:
          DATABASE_URL: postgres://postgres:${{ secrets.TEST_PG_PASSWORD }}@localhost:5432/app_test
          REDIS_URL: redis://localhost:6379/0
          API_URL: http://localhost:3000
      - name: Stop stack
        if: always()
        run: docker compose -f compose.test.yaml down --volumes --remove-orphans

=============== FILE: package.json ===============
{
  "name": "storefront",
  "version": "4.12.0",
  "private": true,
  "scripts": {
    "start": "node src/server.js",
    "test": "node --test test/unit",
    "test:integration": "node scripts/run-integration.js"
  }
}

=============== FILE: Dockerfile ===============
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 3000
CMD ["node", "src/server.js"]
