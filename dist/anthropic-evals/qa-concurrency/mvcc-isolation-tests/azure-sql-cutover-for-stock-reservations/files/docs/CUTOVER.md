# Cutover: stock service to Azure SQL Database

- Target: Azure SQL Database, General Purpose, single database `stock`.
- Date: 2027-01-14, 06:00 UTC.
- Schema: unchanged (deployed with the same migrations).
- App change: connection string only.
- Sign-off items: (1) migrations apply cleanly, (2) isolation suite green,
  (3) load test at 2x peak.
