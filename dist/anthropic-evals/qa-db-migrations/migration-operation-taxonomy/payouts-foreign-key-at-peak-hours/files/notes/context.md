- PostgreSQL 16.4, single primary.
- Flyway 10 runs each migration file in one transaction (default settings).
- `accounts`: 4.1M rows. Every card authorisation updates
  `accounts.available_balance`; ~1,800 updates/s at 14:00 UTC.
- `payouts`: 31M rows, ~9 GB. Written only by the nightly payout batch
  (01:00-01:40 UTC); read by the finance dashboard during the day.
- No index on `payouts` other than its primary key and `payouts_status_idx`.
- `statement_timeout` for the migration role: 0 (none). `lock_timeout`: 0 (none).
