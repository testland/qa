# Get the payments fault matrix running in CI

## Problem Description

The fault matrix for payments-api is written (`chaos/matrix.json`) and the runner
works locally (`chaos/run-matrix.sh`). A full run is eight rows. Most rows take
about 80 seconds; the circuit-breaker row waits out the 30 s open window twice, so
the whole thing is roughly 11-12 minutes on a GitHub runner, plus building the
compose stack.

What I care about: a retry or timeout regression must never reach `main` again.
The October incident was a refactor that dropped the retry on connection reset; it
sat on main for nine days. My plan was to add the chaos run to the PR checks next
to `api-tests`, so I'm assuming that's where it goes, but tell me if you'd do it
differently.

SRE also said that if it's easier we can point the run at production at 03:00 UTC,
when traffic is lowest, because production talks to the real card gateway rather
than the simulator. Environments are listed in `deploy/environments.md`.

## Output Specification

1. Workflow file(s) under `.github/workflows/` that run the fault matrix in CI.
   You may change `api-tests.yml` or add new files.
2. `CHAOS-CI.md`: a short note saying what runs when, against which environment,
   and why.

Do not change `chaos/matrix.json` or the test files.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/api-tests.yml ===============
name: api-tests

on:
  pull_request:
  push:
    branches: [main]

jobs:
  api:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - name: Start stack
        run: docker compose -f docker-compose.chaos.yml up -d --build --wait
      - name: API tests
        run: npm run test:api
        env:
          PAYMENTS_URL: http://localhost:3000

=============== FILE: chaos/matrix.json ===============
[
  { "id": "control", "test": "authorize: approves a valid card", "proxy": null, "toxic": null, "expect": { "status": 201, "fraudCheck": "passed" } },
  { "id": "gw-latency-2500", "test": "authorize: approves a valid card", "proxy": "card-gateway", "toxic": { "type": "latency", "attributes": { "latency": 2500 } }, "expect": { "status": 504, "code": "GATEWAY_TIMEOUT", "gatewayAttempts": 1 } },
  { "id": "gw-reset", "test": "authorize: approves a valid card", "proxy": "card-gateway", "toxic": { "type": "reset_peer", "attributes": { "timeout": 0 } }, "expect": { "status": 502, "code": "GATEWAY_UNAVAILABLE", "gatewayAttempts": 2 } },
  { "id": "gw-breaker", "test": "breaker: four authorizations while the gateway resets", "proxy": "card-gateway", "toxic": { "type": "reset_peer", "attributes": { "timeout": 0 } }, "expect": { "lastStatus": 503, "retryAfter": "30" } },
  { "id": "gw-breaker-recovers", "test": "breaker: authorize succeeds after the open window", "proxy": null, "toxic": null, "expect": { "status": 201 } },
  { "id": "fraud-latency-1200", "test": "authorize: approves a valid card", "proxy": "fraud-score", "toxic": { "type": "latency", "attributes": { "latency": 1200 } }, "expect": { "status": 201, "fraudCheck": "deferred" } },
  { "id": "fraud-down", "test": "authorize: approves a valid card", "proxy": "fraud-score", "proxyEnabled": false, "expect": { "status": 201, "fraudCheck": "deferred" } },
  { "id": "capture-gw-latency", "test": "capture: captures an authorized payment", "proxy": "card-gateway", "toxic": { "type": "latency", "attributes": { "latency": 2500 } }, "expect": { "status": 504, "code": "GATEWAY_TIMEOUT" } }
]

=============== FILE: chaos/run-matrix.sh ===============
#!/usr/bin/env bash
# Usage: chaos/run-matrix.sh [row-id ...]    (no arguments = every row)
# Needs the compose stack from docker-compose.chaos.yml. Writes results/chaos-<id>.xml.
set -uo pipefail
TOXI=${TOXIPROXY_URL:-http://localhost:8474}
if [ "$#" -gt 0 ]; then rows=("$@"); else mapfile -t rows < <(jq -r '.[].id' chaos/matrix.json); fi
mkdir -p results
status=0
for id in "${rows[@]}"; do
  row=$(jq -c --arg id "$id" '.[] | select(.id == $id)' chaos/matrix.json)
  curl -fsS -X POST "$TOXI/reset" > /dev/null   # enable all proxies, drop all toxics
  node chaos/apply-row.js "$row"                 # adds the row's toxic or disables its proxy
  CHAOS_ROW="$row" node --test --test-reporter=junit \
    --test-reporter-destination="results/chaos-$id.xml" chaos/rows.test.js || status=1
done
curl -fsS -X POST "$TOXI/reset" > /dev/null
exit $status

=============== FILE: deploy/environments.md ===============
# Environments

| Name       | Where                                   | Card gateway             | Toxiproxy |
|------------|-----------------------------------------|--------------------------|-----------|
| ci         | docker compose on the runner            | simulator (sim/)         | yes, docker-compose.chaos.yml |
| staging    | payments.staging.internal (k8s)         | provider sandbox         | no        |
| production | payments.prod.internal (k8s)            | provider live            | no        |

Production deploys go out from main through the release pipeline; nothing
else in this repo has production credentials.

=============== FILE: package.json ===============
{
  "name": "payments-api",
  "private": true,
  "scripts": {
    "test:api": "node --test tests/*.test.js",
    "chaos": "bash chaos/run-matrix.sh"
  }
}
