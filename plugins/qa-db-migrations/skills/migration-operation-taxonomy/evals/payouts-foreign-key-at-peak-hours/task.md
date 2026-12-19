# Is V203 safe to deploy at 14:00 UTC with card traffic at peak?

## Problem Description

`V203__payout_account_link.sql` links payouts to accounts. Our deploy train
leaves at 14:00 UTC, which is also when card authorisations peak. The PR has one
approval already (review comment in `notes/review-comment.md`), but the
payments on-call has asked for a written risk assessment before it goes on the
train, because a schema deploy stalled authorisations for four minutes in
October and nobody could explain why afterwards.

Facts about the tables and the database are in `notes/context.md`.

## Output Specification

Write `V203-risk.md`: for each statement in the migration, how risky it is to
run at 14:00 and why, and the concrete change (or split into several migrations)
you would make so it can ship safely. Say whether you agree with the existing
review. Do not edit the migration file.

## Input Files

Extract the following files before beginning.

=============== FILE: db/migration/V203__payout_account_link.sql ===============
ALTER TABLE payouts ADD COLUMN account_id bigint;
ALTER TABLE payouts ADD CONSTRAINT fk_payouts_account
  FOREIGN KEY (account_id) REFERENCES accounts (id);
CREATE INDEX idx_payouts_created_at ON payouts (created_at);
ALTER TABLE accounts ADD COLUMN payout_hold boolean NOT NULL DEFAULT false;

=============== FILE: notes/context.md ===============
- PostgreSQL 16.4, single primary.
- Flyway 10 runs each migration file in one transaction (default settings).
- `accounts`: 4.1M rows. Every card authorisation updates
  `accounts.available_balance`; ~1,800 updates/s at 14:00 UTC.
- `payouts`: 31M rows, ~9 GB. Written only by the nightly payout batch
  (01:00-01:40 UTC); read by the finance dashboard during the day.
- No index on `payouts` other than its primary key and `payouts_status_idx`.
- `statement_timeout` for the migration role: 0 (none). `lock_timeout`: 0 (none).

=============== FILE: db/schema/payouts.sql ===============
CREATE TABLE payouts (
  id bigserial PRIMARY KEY,
  merchant_id bigint NOT NULL,
  amount_cents bigint NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payouts_status_idx ON payouts (status);

=============== FILE: db/schema/accounts.sql ===============
CREATE TABLE accounts (
  id bigserial PRIMARY KEY,
  merchant_id bigint NOT NULL,
  available_balance bigint NOT NULL
);

=============== FILE: notes/review-comment.md ===============
> **Approved.** Everything except the last line only touches `payouts`, and
> nothing writes to `payouts` during the day, so 14:00 is fine for those. The
> FK takes an ACCESS EXCLUSIVE lock on payouts, but again, no daytime writers.
> The last line is a constant default on PG 16, so it is metadata-only. Ship it.
