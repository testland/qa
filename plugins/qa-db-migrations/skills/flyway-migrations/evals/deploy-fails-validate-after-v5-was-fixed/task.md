# Prod deploy fails Flyway validate after V5 was corrected

## Problem Description

Two things were wrong in `V5__create_orders.sql`: the `status` default was still
`'new'` although the app has used `'pending'` since the November refactor, and
there was no index for the "orders by customer and status" query that now
dominates the order-history page. I corrected both directly in V5 so the file
describes what the table should be, and merged it yesterday.

Last night's production deploy stopped at validation (log in
`notes/deploy-2026-12-18.log`, and `notes/prod-info.txt` is `flyway info` from
the same run). The error says to either revert or run repair. Reverting would
lose the fix, so repair sounds like the answer - I can run Flyway against prod
from the bastion host. I want tonight's deploy to go through and production to
end up with the corrected default and the index.

## Output Specification

- Leave `db/migration/` and `flyway.conf` as they should be committed.
- In your answer, give the exact Flyway commands to run before and during
  tonight's deploy (this machine has no Flyway or JVM, so you cannot run them),
  and what `flyway info` should show afterwards.

## Input Files

Extract the following files before beginning.

=============== FILE: flyway.conf ===============
# url, user and password come from FLYWAY_URL / FLYWAY_USER / FLYWAY_PASSWORD
flyway.locations=filesystem:db/migration
flyway.cleanDisabled=true
flyway.validateOnMigrate=true
flyway.outOfOrder=false

=============== FILE: db/migration/V1__create_customers.sql ===============
CREATE TABLE customers (
  id bigserial PRIMARY KEY,
  email text NOT NULL UNIQUE
);

=============== FILE: db/migration/V2__create_products.sql ===============
CREATE TABLE products (
  id bigserial PRIMARY KEY,
  sku text NOT NULL UNIQUE,
  price_cents integer NOT NULL
);

=============== FILE: db/migration/V3__add_customer_name.sql ===============
ALTER TABLE customers ADD COLUMN full_name text;

=============== FILE: db/migration/V4__create_carts.sql ===============
CREATE TABLE carts (
  id bigserial PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers (id)
);

=============== FILE: db/migration/V5__create_orders.sql ===============
CREATE TABLE orders (
  id bigserial PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers (id),
  status varchar(20) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_customer_status ON orders (customer_id, status);

=============== FILE: db/migration/V6__create_order_lines.sql ===============
CREATE TABLE order_lines (
  id bigserial PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders (id),
  product_id bigint NOT NULL REFERENCES products (id),
  quantity integer NOT NULL
);

=============== FILE: notes/v5.diff ===============
--- a/db/migration/V5__create_orders.sql
+++ b/db/migration/V5__create_orders.sql
@@ -1,6 +1,7 @@
 CREATE TABLE orders (
   id bigserial PRIMARY KEY,
   customer_id bigint NOT NULL REFERENCES customers (id),
-  status varchar(20) NOT NULL DEFAULT 'new',
+  status varchar(20) NOT NULL DEFAULT 'pending',
   created_at timestamptz NOT NULL DEFAULT now()
 );
+CREATE INDEX idx_orders_customer_status ON orders (customer_id, status);

=============== FILE: notes/deploy-2026-12-18.log ===============
Flyway Community Edition 10.21.0 by Redgate
Database: jdbc:postgresql://prod-db.internal:5432/shop (PostgreSQL 16.4)
ERROR: Validate failed: Migrations have failed validation
Migration checksum mismatch for migration version 5
-> Applied to database : 1046385012
-> Resolved locally    : -1517349920
Either revert the changes to the migration, or run repair to update the schema history.

=============== FILE: notes/prod-info.txt ===============
+-----------+---------+-------------------+------+---------------------+---------+
| Category  | Version | Description       | Type | Installed On        | State   |
+-----------+---------+-------------------+------+---------------------+---------+
| Versioned | 1       | create customers  | SQL  | 2026-09-02 10:14:21 | Success |
| Versioned | 2       | create products   | SQL  | 2026-09-02 10:14:21 | Success |
| Versioned | 3       | add customer name | SQL  | 2026-09-30 21:03:55 | Success |
| Versioned | 4       | create carts      | SQL  | 2026-10-21 21:01:12 | Success |
| Versioned | 5       | create orders     | SQL  | 2026-11-04 21:02:40 | Success |
| Versioned | 6       | create order lines| SQL  | 2026-11-04 21:02:41 | Success |
+-----------+---------+-------------------+------+---------------------+---------+
