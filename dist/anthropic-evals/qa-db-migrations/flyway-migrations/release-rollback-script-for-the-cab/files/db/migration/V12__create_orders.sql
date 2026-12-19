CREATE TABLE orders (
  id bigserial PRIMARY KEY,
  customer_id bigint NOT NULL,
  shipped_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
