# CHG-4471: risk review of the customer-profile migration for Thursday's window

## Problem Description

The change advisory board wants a risk review of `V87__customer_profile.sql`
before it approves Thursday's 02:00 UTC window. The window is 45 minutes and the
storefront stays up during it, so anything that stops writes to `customers` or
`orders` for more than a few seconds is a problem.

Last quarter's review template was written by our Postgres team and the board
liked it, so they asked me to use the same approach. I am not a DBA. The engine
details and current definitions are in `CHG-4471.md` and `db/schema/`.

## Output Specification

Write `CHG-4471-review.md`: one entry per statement in `V87__customer_profile.sql`
with how risky it is to run in the window and the reason, what to do instead
where it is too risky, and a summary at the end the board can read in a minute.
Do not change the migration file itself.

## Input Files

Extract the following files before beginning.

=============== FILE: CHG-4471.md ===============
# CHG-4471 - customer profile fields

- Engine: MySQL 8.0.36 (Amazon RDS), InnoDB, `character_set_server = utf8mb4`,
  `sql_mode` includes `STRICT_TRANS_TABLES`.
- Parameter group: defaults, so `foreign_key_checks = 1`.
- Row counts (2026-12-17): `customers` 22,418,903; `orders` 141,077,250;
  `customer_tags` 1,204.
- Peak write rate on `customers`: ~350/s; on `orders`: ~900/s. Thursday
  02:00 UTC is roughly 30% of peak.
- Migration tool: Flyway, one file per release.

=============== FILE: db/migration/V87__customer_profile.sql ===============
ALTER TABLE customers ADD INDEX idx_customers_email (email);
ALTER TABLE customers MODIFY display_name VARCHAR(80) NOT NULL;
ALTER TABLE customers MODIFY bio VARCHAR(700) NULL;
ALTER TABLE customers ADD COLUMN marketing_opt_in TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE customers MODIFY phone VARCHAR(20) NULL;
ALTER TABLE orders ADD CONSTRAINT fk_orders_customer
  FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE customer_tags MODIFY label VARCHAR(120) NOT NULL;

=============== FILE: db/schema/customers.sql ===============
CREATE TABLE customers (
  id BIGINT NOT NULL AUTO_INCREMENT,
  email VARCHAR(191) NOT NULL,
  display_name VARCHAR(50) NOT NULL,
  bio VARCHAR(500) NULL,
  phone VARCHAR(32) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

=============== FILE: db/schema/orders.sql ===============
CREATE TABLE orders (
  id BIGINT NOT NULL AUTO_INCREMENT,
  customer_id BIGINT NOT NULL,
  total_cents BIGINT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_orders_customer (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

=============== FILE: db/schema/customer_tags.sql ===============
CREATE TABLE customer_tags (
  id INT NOT NULL AUTO_INCREMENT,
  label VARCHAR(40) NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

=============== FILE: reviews/CHG-4302-review.md ===============
# CHG-4302 review (PostgreSQL 15, last quarter) - template

| # | Statement | Risk | Why | Instead |
|---|---|---|---|---|
| 1 | CREATE INDEX ix_invoices_status ON invoices (status) | High | Blocks inserts/updates/deletes on invoices for the whole build (SHARE lock), 60M rows | CREATE INDEX CONCURRENTLY in its own non-transactional migration |
| 2 | ALTER TABLE invoices ALTER COLUMN memo TYPE varchar(400) | Low | Widening varchar, no rewrite | - |
| 3 | ALTER TABLE invoices ADD COLUMN paid boolean NOT NULL DEFAULT false | Low | Constant default, metadata only since PG 11 | - |

Summary: 1 high, 0 medium, 2 low.
