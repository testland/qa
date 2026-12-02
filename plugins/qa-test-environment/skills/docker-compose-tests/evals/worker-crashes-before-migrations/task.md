# Integration stack fails to come up about one run in five

## Problem Description

`scripts/ci-integration.sh` brings up the job-queue stack from
`compose.test.yaml` and runs the integration tests in the `tests` container.
Roughly one run in five dies before a single test executes, with one of:

```
api-1     | Error: connect ECONNREFUSED 172.18.0.2:5432
api-1     | npm error command failed: node-pg-migrate up
api-1 exited with code 1
```

```
worker-1  | error: relation "jobs" does not exist
worker-1 exited with code 1
```

In October we raised the `sleep` from 10 to 25 seconds. The failures got
rarer, not gone, and every run now pays the 25 seconds. A cold CI runner can
take well over 25 seconds to pull and start Postgres, while a warm laptop
needs about four.

## Output Specification

- Rework `compose.test.yaml` and `scripts/ci-integration.sh` so the tests
  start only once the stack can actually serve them, on a cold runner or a
  warm laptop, with no fixed waiting.
- The script must still exit with the tests' exit code and always tear the
  stack down.
- Keep the images and the environment variables; the tests still run with
  `npm run test:integration`.
- `src/server.js` already serves `GET /health` (200 once it is listening).

## Input Files

Extract the following files before beginning.

=============== FILE: compose.test.yaml ===============
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${PG_PASSWORD:?set PG_PASSWORD}
      POSTGRES_DB: jobs_test

  api:
    build: .
    command: sh -c "npm run db:migrate && node src/server.js"
    environment:
      DATABASE_URL: postgres://postgres:${PG_PASSWORD}@db:5432/jobs_test
      PORT: "3000"
    depends_on:
      - db

  worker:
    build: .
    command: node src/worker.js
    environment:
      DATABASE_URL: postgres://postgres:${PG_PASSWORD}@db:5432/jobs_test
    depends_on:
      - db

  tests:
    build: .
    command: npm run test:integration
    environment:
      API_URL: http://api:3000
      DATABASE_URL: postgres://postgres:${PG_PASSWORD}@db:5432/jobs_test
    depends_on:
      - api
      - worker
    profiles: [tests]

=============== FILE: scripts/ci-integration.sh ===============
#!/usr/bin/env bash
set -u

docker compose -f compose.test.yaml up -d --build
sleep 25   # was 10; raised after the flaky runs in October
docker compose -f compose.test.yaml run --rm tests
code=$?
docker compose -f compose.test.yaml down --volumes --remove-orphans
exit $code

=============== FILE: Dockerfile ===============
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
CMD ["node", "src/server.js"]

=============== FILE: package.json ===============
{
  "name": "job-queue",
  "version": "0.18.2",
  "private": true,
  "scripts": {
    "db:migrate": "node-pg-migrate up",
    "start": "node src/server.js",
    "test:integration": "node --test test/integration"
  },
  "dependencies": {
    "node-pg-migrate": "7.9.1",
    "pg": "8.13.1"
  }
}

=============== FILE: src/worker.js ===============
'use strict';

const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Claims queued jobs once a second. Any database error is fatal: in
// production the orchestrator restarts the worker.
setInterval(async () => {
  try {
    const { rows } = await pool.query(
      "UPDATE jobs SET status = 'running' WHERE id IN (SELECT id FROM jobs WHERE status = 'queued' ORDER BY id LIMIT 10 FOR UPDATE SKIP LOCKED) RETURNING id",
    );
    for (const row of rows) console.log(`claimed job ${row.id}`);
  } catch (err) {
    console.error(`error: ${err.message}`);
    process.exit(1);
  }
}, 1000);
