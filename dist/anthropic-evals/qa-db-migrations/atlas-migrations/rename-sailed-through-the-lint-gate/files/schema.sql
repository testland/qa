CREATE TABLE "orders" (
  "id" bigserial NOT NULL,
  "customer_id" bigint NOT NULL,
  "total_cents" integer NOT NULL,
  "currency" character(3) NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE INDEX "orders_customer_id_idx" ON "orders" ("customer_id");
