CREATE TABLE carts (
  id bigserial PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers (id)
);
