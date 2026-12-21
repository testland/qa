# Lint gate passed a column rename that took checkout down

## Problem Description

On 8 December we merged `20261208093000_rename_orders_total.sql`, which renames
`orders.total` to `orders.total_cents`. The migration PR check was green. During
the rollout the old API pods were still selecting `total`, and checkout returned
500s for eleven minutes until the last old pod drained.

After INC-2291 in the summer we added a `lint` block to `atlas.hcl` precisely so
the PR check would fail on dangerous migrations, and the workflow runs lint
against everything the branch adds. So either the check did not see the rename
or it saw it and let it through - I have pasted the lint output from that PR in
`ci-logs/lint-pr-418.txt` and the job itself finished with success.

My branch adds `20261218110000_add_orders_currency.sql`. `orders` has about 8
million rows in production. I don't want it to be the next incident.

## Output Specification

- Change the repo so that the PR check fails on this class of migration from now
  on (the rename that already shipped, and anything like it).
- Change my pending migration so that it passes the stricter check.
- In your answer, list the exact `atlas` commands I should run locally before I
  push (this machine has no Atlas CLI and no Docker, so you cannot run them).

## Input Files

Extract the following files before beginning.

=============== FILE: atlas.hcl ===============
# Fail the build on anything dangerous (added after INC-2291).
lint {
  destructive {
    error = true
  }
}

env "ci" {
  src = "file://schema.sql"
  dev = "docker://postgres/16/dev?search_path=public"
  migration {
    dir = "file://migrations"
  }
}

env "prod" {
  url = getenv("DATABASE_URL")
  migration {
    dir = "file://migrations"
  }
}

=============== FILE: .github/workflows/migrations.yml ===============
name: migrations
on:
  pull_request:
    paths: ["migrations/**", "schema.sql", "atlas.hcl"]
  push:
    branches: [main]
    paths: ["migrations/**"]

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: ariga/setup-atlas@v0
        with:
          cloud-token: ${{ secrets.ATLAS_CLOUD_TOKEN }}
      - name: Validate
        run: atlas migrate validate --env ci
      - name: Lint
        run: atlas migrate lint --env ci --git-base origin/main

  deploy:
    needs: gate
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ariga/setup-atlas@v0
        with:
          cloud-token: ${{ secrets.ATLAS_CLOUD_TOKEN }}
      - name: Apply
        env:
          DATABASE_URL: ${{ secrets.PROD_DATABASE_URL }}
        run: atlas migrate apply --env prod

=============== FILE: migrations/20261120101500_create_orders.sql ===============
CREATE TABLE "orders" (
  "id" bigserial NOT NULL,
  "customer_id" bigint NOT NULL,
  "total" integer NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE INDEX "orders_customer_id_idx" ON "orders" ("customer_id");

=============== FILE: migrations/20261208093000_rename_orders_total.sql ===============
ALTER TABLE "orders" RENAME COLUMN "total" TO "total_cents";

=============== FILE: migrations/20261218110000_add_orders_currency.sql ===============
ALTER TABLE "orders" ADD COLUMN "currency" character(3) NOT NULL;

=============== FILE: migrations/atlas.sum ===============
h1:Qm1oZ0p3WjN6dEJ0c2lUY2pWb1N3aXZqWm1oU0JiK2E9
20261120101500_create_orders.sql h1:aUVxdUhUY0lQb1BzK0tCR0JmZ3h3d0lYb3ZqcjM4R1U9
20261208093000_rename_orders_total.sql h1:Yk5mYnJ1TnVkRzN6eW9XQ0p1bE9ob0ZmT0N4cGJFc0E9
20261218110000_add_orders_currency.sql h1:c0Jxb0d5cXJtT1d0Vk9QQ2VnM3VQWGpqV1N3QzFwNUU9

=============== FILE: schema.sql ===============
CREATE TABLE "orders" (
  "id" bigserial NOT NULL,
  "customer_id" bigint NOT NULL,
  "total_cents" integer NOT NULL,
  "currency" character(3) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE INDEX "orders_customer_id_idx" ON "orders" ("customer_id");

=============== FILE: ci-logs/lint-pr-418.txt ===============
# migrations / gate / Lint  -  PR 418, 2026-12-08 09:41 UTC  -  job result: success
Analyzing changes from version 20261120101500 to 20261208093000 (1 migration in total):

  -- analyzing version 20261208093000
    -- backward incompatible changes detected:
      -- L1: Renaming column "total" to "total_cents"
         https://atlasgo.io/lint/analyzers#BC102
  -- ok (388.2us)

  -------------------------
  -- 27.5ms
  -- 1 version with warnings
  -- 1 schema change
  -- 1 diagnostic

=============== FILE: ci-logs/prod-status-2026-12-18.txt ===============
$ atlas migrate status --env prod
Migration Status: OK
  -- Current Version: 20261208093000
  -- Next Version:    Already at latest version
  -- Executed Files:  2
  -- Pending Files:   0
