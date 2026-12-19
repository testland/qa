CREATE TABLE "invoice_reminders" (
  "id" bigserial NOT NULL,
  "invoice_id" bigint NOT NULL REFERENCES "invoices" ("id"),
  "send_at" timestamptz NOT NULL,
  PRIMARY KEY ("id")
);
