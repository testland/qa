# Put the API fuzzer into CI so spec drift is caught on the PR that causes it

## Problem Description

Until now RESTler has only been run by hand with `fuzz/run-restler.sh`. In
November two routes were renamed in code without updating `api/openapi.yaml`
(details in `notes/november-drift.md`). Client SDKs generated from the spec broke
and nobody noticed for three weeks, even though someone ran the fuzz script twice
in that window and it found "nothing".

I want two things from CI: drift like November's caught on the pull request that
introduces it, and real fuzzing for reliability bugs on a regular schedule. A
fuzz-lean pass against staging takes about 25 minutes. The service and its
database start in about a minute with `docker compose up -d --wait`.

## Output Specification

1. Workflow file(s) under `.github/workflows/` (you may change `ci.yml`).
2. `FUZZ-CI.md`: what runs on PRs and what runs on a schedule, against which
   target, and what makes each job fail.

Keep `fuzz/run-restler.sh` working for local use; change it if you need to.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/ci.yml ===============
name: ci

on:
  pull_request:
  push:
    branches: [main]

jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - run: npm ci
      - run: npm test

  deploy-staging:
    if: github.ref == 'refs/heads/main'
    needs: build-test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: ./deploy/deploy.sh staging

=============== FILE: fuzz/run-restler.sh ===============
#!/usr/bin/env bash
# Local use: fuzz/run-restler.sh <host> [port]
set -euo pipefail
HOST=${1:?host}
PORT=${2:-443}
docker build -t restler ./.restler/
docker run --rm -v "$PWD:/work" -w /work restler compile --api_spec /work/api/openapi.yaml
docker run --rm -v "$PWD:/work" -w /work restler fuzz-lean \
  --grammar_file /work/Compile/grammar.py \
  --dictionary_file /work/Compile/dict.json \
  --settings /work/Compile/engine_settings.json \
  --target_ip "$HOST" --target_port "$PORT"
echo "done - see FuzzLean/"

=============== FILE: docker-compose.yml ===============
services:
  api:
    build: .
    ports: ["8080:8080"]
    environment:
      DATABASE_URL: postgres://tasks:tasks@db:5432/tasks
      AUTH_MODE: static-test-token
    depends_on:
      db:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://localhost:8080/health"]
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: tasks
      POSTGRES_PASSWORD: tasks
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "tasks"]

=============== FILE: notes/november-drift.md ===============
# November spec drift

- PR "task state cleanup" renamed `PATCH /tasks/{taskId}/state` to
  `PATCH /tasks/{taskId}/status` in the router. The spec still says `/state`.
- PR "archive via flag" removed `POST /projects/{projectId}/archive` and replaced
  it with a field on `PATCH /projects/{projectId}`. The spec still lists `/archive`.
- Both merged green. Fuzz-lean ran twice against staging afterwards
  (Nov 12, Nov 19). Both runs: 0 bugs. The two stale routes just returned 404 and
  the run carried on.

=============== FILE: api/openapi.yaml ===============
openapi: 3.0.3
info: { title: tasks-api, version: 2.4.0 }
paths:
  /projects:
    post:
      requestBody: { content: { application/json: { schema: { $ref: '#/components/schemas/NewProject' } } } }
      responses: { '201': { description: created, content: { application/json: { schema: { $ref: '#/components/schemas/Project' } } } } }
  /projects/{projectId}:
    parameters: [{ name: projectId, in: path, required: true, schema: { type: string } }]
    get: { responses: { '200': { description: ok } } }
    patch: { responses: { '200': { description: ok } } }
    delete: { responses: { '204': { description: deleted } } }
  /projects/{projectId}/archive:
    parameters: [{ name: projectId, in: path, required: true, schema: { type: string } }]
    post: { responses: { '200': { description: archived } } }
  /projects/{projectId}/tasks:
    parameters: [{ name: projectId, in: path, required: true, schema: { type: string } }]
    post: { responses: { '201': { description: created } } }
    get: { responses: { '200': { description: ok } } }
  /tasks/{taskId}/state:
    parameters: [{ name: taskId, in: path, required: true, schema: { type: string } }]
    patch: { responses: { '200': { description: ok } } }
components:
  schemas:
    NewProject: { type: object, required: [name], properties: { name: { type: string } } }
    Project: { type: object, properties: { id: { type: string }, name: { type: string } } }
