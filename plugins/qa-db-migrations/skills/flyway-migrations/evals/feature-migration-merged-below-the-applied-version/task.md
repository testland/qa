# Staging and prod deploys red since the loyalty-tier PR merged

## Problem Description

The loyalty-tier PR (opened 8 December, merged this morning) added
`V8__add_customer_loyalty_tier.sql`. While it was in review, the shipments PR
took V9 and went out to staging and production on 15 December. Since this
morning's merge, both the staging and the production deploy jobs fail at
`flyway migrate` (log in `notes/deploy-prod-2026-12-19.log`).

The error offers two options and I do not know which one is right for us: ignore
the migration, or turn on out-of-order. Whichever it is, I would like it done in
the repo so the pipeline is green again tonight and production gets the loyalty
column. Deploys only ever run from `main`; nobody has run the loyalty branch
against staging or production. The two migrations touch different tables.

## Output Specification

- Change `db/migration/` and/or `flyway.conf` as they should be committed.
- In your answer, explain the choice and give the `flyway info` you expect on
  production after tonight's deploy (no Flyway or JVM on this machine).

## Input Files

Extract the following files before beginning.

=============== FILE: flyway.conf ===============
# url, user and password come from FLYWAY_URL / FLYWAY_USER / FLYWAY_PASSWORD
flyway.locations=filesystem:db/migration
flyway.cleanDisabled=true
flyway.validateOnMigrate=true

=============== FILE: db/migration/V6__create_order_lines.sql ===============
CREATE TABLE order_lines (
  id bigserial PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders (id),
  quantity integer NOT NULL
);

=============== FILE: db/migration/V7__add_order_notes.sql ===============
ALTER TABLE orders ADD COLUMN notes text;

=============== FILE: db/migration/V8__add_customer_loyalty_tier.sql ===============
ALTER TABLE customers ADD COLUMN loyalty_tier text NOT NULL DEFAULT 'none';

=============== FILE: db/migration/V9__create_shipments.sql ===============
CREATE TABLE shipments (
  id bigserial PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders (id),
  carrier text NOT NULL,
  shipped_at timestamptz
);

=============== FILE: notes/deploy-prod-2026-12-19.log ===============
Flyway Community Edition 10.21.0 by Redgate
Database: jdbc:postgresql://prod-db.internal:5432/shop (PostgreSQL 16.4)
ERROR: Validate failed: Migrations have failed validation
Detected resolved migration not applied to database: 8.
To ignore this migration, set -ignoreMigrationPatterns='*:ignored'.
To allow executing this migration, set -outOfOrder=true.

=============== FILE: notes/prod-info-2026-12-19.txt ===============
+-----------+---------+---------------------------+------+---------------------+---------+
| Category  | Version | Description               | Type | Installed On        | State   |
+-----------+---------+---------------------------+------+---------------------+---------+
| Versioned | 6       | create order lines        | SQL  | 2026-11-04 21:02:41 | Success |
| Versioned | 7       | add order notes           | SQL  | 2026-12-01 21:05:10 | Success |
| Versioned | 8       | add customer loyalty tier | SQL  |                     | Ignored |
| Versioned | 9       | create shipments          | SQL  | 2026-12-15 21:04:33 | Success |
+-----------+---------+---------------------------+------+---------------------+---------+

=============== FILE: notes/staging-info-2026-12-19.txt ===============
+-----------+---------+---------------------------+------+---------------------+---------+
| Category  | Version | Description               | Type | Installed On        | State   |
+-----------+---------+---------------------------+------+---------------------+---------+
| Versioned | 7       | add order notes           | SQL  | 2026-11-30 14:22:03 | Success |
| Versioned | 8       | add customer loyalty tier | SQL  |                     | Ignored |
| Versioned | 9       | create shipments          | SQL  | 2026-12-12 10:41:57 | Success |
+-----------+---------+---------------------------+------+---------------------+---------+
