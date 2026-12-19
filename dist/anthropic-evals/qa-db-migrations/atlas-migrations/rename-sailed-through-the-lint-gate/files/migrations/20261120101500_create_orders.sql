CREATE TABLE "orders" (
  "id" bigserial NOT NULL,
  "customer_id" bigint NOT NULL,
  "total" integer NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY ("id")
);
CREATE INDEX "orders_customer_id_idx" ON "orders" ("customer_id");
