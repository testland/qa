CREATE TABLE payouts (
  id bigserial PRIMARY KEY,
  merchant_id bigint NOT NULL,
  amount_cents bigint NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payouts_status_idx ON payouts (status);
