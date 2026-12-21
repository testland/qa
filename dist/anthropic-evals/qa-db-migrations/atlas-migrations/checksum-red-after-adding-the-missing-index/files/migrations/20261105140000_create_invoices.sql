CREATE TABLE "invoices" (
  "id" bigserial NOT NULL,
  "customer_id" bigint NOT NULL REFERENCES "customers" ("id"),
  "amount_cents" integer NOT NULL,
  "due_on" date NOT NULL,
  PRIMARY KEY ("id")
);
CREATE INDEX "invoices_customer_id_idx" ON "invoices" ("customer_id");
