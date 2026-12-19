# CHG-4302 review (PostgreSQL 15, last quarter) - template

| # | Statement | Risk | Why | Instead |
|---|---|---|---|---|
| 1 | CREATE INDEX ix_invoices_status ON invoices (status) | High | Blocks inserts/updates/deletes on invoices for the whole build (SHARE lock), 60M rows | CREATE INDEX CONCURRENTLY in its own non-transactional migration |
| 2 | ALTER TABLE invoices ALTER COLUMN memo TYPE varchar(400) | Low | Widening varchar, no rewrite | - |
| 3 | ALTER TABLE invoices ADD COLUMN paid boolean NOT NULL DEFAULT false | Low | Constant default, metadata only since PG 11 | - |

Summary: 1 high, 0 medium, 2 low.
