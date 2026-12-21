CREATE TABLE accounts (
  id bigserial PRIMARY KEY,
  merchant_id bigint NOT NULL,
  available_balance bigint NOT NULL
);
