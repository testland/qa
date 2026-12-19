ALTER TABLE events ADD COLUMN source text NOT NULL DEFAULT 'api';
ALTER TABLE events ADD COLUMN public_id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE event_types ADD COLUMN updated_at timestamptz NOT NULL DEFAULT clock_timestamp();
ALTER TABLE audit_log ALTER COLUMN actor_id TYPE bigint;
