- Production: PostgreSQL 15.8. Staging: PostgreSQL 16.4.
- `events`: ~312M rows, ~41 GB heap, 3 indexes; ingest writes ~2,500 rows/s.
  Staging `events` holds ~18k rows.
- `event_types`: 214 rows.
- `audit_log`: owned by the compliance team. We can write to it through
  migrations but have no access to its statistics; size unknown to us.
  `actor_id` is currently `integer`.
