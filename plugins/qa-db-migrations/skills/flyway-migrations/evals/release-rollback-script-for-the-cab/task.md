# CAB needs a tested rollback for the release 14 schema change

## Problem Description

Release 14 deploys on Thursday and includes one schema change,
`V14__order_fulfillment_status.sql`. Since the October incident the change board
will not approve a release that changes the schema unless the repo contains a
rollback for that change and CI has shown that the rollback runs cleanly against
a database migrated to the release. The board meets Wednesday.

Nobody here has written one for this project before. Our pipeline is the one in
`.github/workflows/db-pr.yml`; the production deploy uses the same Flyway image
with `migrate`. The rollback is for the case where release 14 has gone out and
we decide to back the schema change out; if all goes well it is never run.

## Output Specification

- Add the rollback for V14 to the repo.
- Extend `.github/workflows/db-pr.yml` so CI proves the rollback works against a
  database migrated through V14.
- Thursday's normal deploy must still deliver V14 as written.
- In your answer, give the exact steps an operator would follow to roll back in
  production, and say what the rollback cannot undo.

## Input Files

Extract the following files before beginning.

=============== FILE: flyway.conf ===============
# url, user and password come from FLYWAY_URL / FLYWAY_USER / FLYWAY_PASSWORD
flyway.locations=filesystem:db/migration
flyway.cleanDisabled=true
flyway.validateOnMigrate=true

=============== FILE: db/migration/V12__create_orders.sql ===============
CREATE TABLE orders (
  id bigserial PRIMARY KEY,
  customer_id bigint NOT NULL,
  shipped_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

=============== FILE: db/migration/V13__add_order_carrier.sql ===============
ALTER TABLE orders ADD COLUMN carrier text;

=============== FILE: db/migration/V14__order_fulfillment_status.sql ===============
ALTER TABLE orders ADD COLUMN fulfillment_status text NOT NULL DEFAULT 'pending';
UPDATE orders SET fulfillment_status = 'shipped' WHERE shipped_at IS NOT NULL;
CREATE INDEX idx_orders_fulfillment_status ON orders (fulfillment_status);

=============== FILE: .github/workflows/db-pr.yml ===============
name: db-pr
on:
  pull_request:
    paths: ["db/**", "flyway.conf"]

jobs:
  migrate:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: ${{ secrets.CI_DB_PASSWORD }}
        ports: ["5432:5432"]
    env:
      FLYWAY_URL: jdbc:postgresql://localhost:5432/postgres
      FLYWAY_USER: postgres
      FLYWAY_PASSWORD: ${{ secrets.CI_DB_PASSWORD }}
    steps:
      - uses: actions/checkout@v4
      - name: Migrate
        run: |
          docker run --rm --network=host \
            -e FLYWAY_URL -e FLYWAY_USER -e FLYWAY_PASSWORD \
            -v "$PWD/flyway.conf:/flyway/conf/flyway.conf" \
            -v "$PWD/db/migration:/flyway/db/migration" -w /flyway \
            flyway/flyway:10.21 migrate
      - name: Schema tests
        run: ./scripts/schema-tests.sh

=============== FILE: notes/last-prod-deploy.log ===============
Flyway Community Edition 10.21.0 by Redgate
Database: jdbc:postgresql://prod-db.internal:5432/shop (PostgreSQL 16.4)
Successfully validated 13 migrations (execution time 00:00.041s)
Current version of schema "public": 12
Migrating schema "public" to version "13 - add order carrier"
Successfully applied 1 migration to schema "public", now at version v13 (execution time 00:00.118s)
