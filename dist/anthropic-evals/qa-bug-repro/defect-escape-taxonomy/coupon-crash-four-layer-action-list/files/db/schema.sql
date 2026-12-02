-- coupons.expires_at: NULL means the coupon never expires (since 2025-02).
CREATE TABLE coupons (
  code        TEXT PRIMARY KEY,
  pct         NUMERIC(5,2) NOT NULL,
  expires_at  TIMESTAMPTZ NULL
);
