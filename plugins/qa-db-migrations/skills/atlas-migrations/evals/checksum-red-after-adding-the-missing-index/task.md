# Migration check red with checksum mismatch after adding the invoices index

## Problem Description

The customer invoices page in production is slow because `invoices.customer_id`
has no index; the table was created in November without one. On my branch
(`feature/invoice-reminders`) I added the missing index to the migration that
creates `invoices`, since that is where it should have been from the start, and
while I was at it I changed one column in my own new reminders migration.

Now the PR check fails at the validate step with a checksum error (log in
`notes/ci-validate.log`). The message says to run `atlas migrate hash`, but I do
not have Atlas or Docker on this laptop, and I would rather someone looked at it
properly than I just regenerate the file. `notes/branch-diff.txt` is
`git diff main -- migrations/` and `notes/prod-status.txt` is what the deploy
job printed this morning.

What I need: the branch in a state where the check passes, and production
actually ends up with the index after the next deploy.

## Output Specification

- Leave the `migrations/` directory exactly as it should be committed.
- In your answer, list the commands I need to run locally before pushing (I will
  run them on a machine with Atlas), in order.
- Do not invent hash values in `migrations/atlas.sum`.

## Input Files

Extract the following files before beginning.

=============== FILE: migrations/20261020083000_create_customers.sql ===============
CREATE TABLE "customers" (
  "id" bigserial NOT NULL,
  "email" text NOT NULL,
  PRIMARY KEY ("id")
);

=============== FILE: migrations/20261105140000_create_invoices.sql ===============
CREATE TABLE "invoices" (
  "id" bigserial NOT NULL,
  "customer_id" bigint NOT NULL REFERENCES "customers" ("id"),
  "amount_cents" integer NOT NULL,
  "due_on" date NOT NULL,
  PRIMARY KEY ("id")
);
CREATE INDEX "invoices_customer_id_idx" ON "invoices" ("customer_id");

=============== FILE: migrations/20261201120000_add_invoice_status.sql ===============
ALTER TABLE "invoices" ADD COLUMN "status" text NOT NULL DEFAULT 'open';

=============== FILE: migrations/20261212093000_add_invoice_reminders.sql ===============
CREATE TABLE "invoice_reminders" (
  "id" bigserial NOT NULL,
  "invoice_id" bigint NOT NULL REFERENCES "invoices" ("id"),
  "send_at" timestamptz NOT NULL,
  PRIMARY KEY ("id")
);

=============== FILE: migrations/atlas.sum ===============
h1:9mWm2fQnKk0cJ3o1F8XWm0qkqQ7VJx3kPpH7qv3tQ4Y=
20261020083000_create_customers.sql h1:Ue5b0Gg7mQd1oXq1n4c3pM0X1h3yqF0q7d0n9m8i6aE=
20261105140000_create_invoices.sql h1:3cJ0n1ZkzQ2v4mYb2Q0k5c2xw4pYhVq0lYwq8p1r0nM=
20261201120000_add_invoice_status.sql h1:Jm1o8b2x0QyT7cWm3d0Pq4m9x8YbVf2kQ1n0hM5t3sE=
20261212093000_add_invoice_reminders.sql h1:7Xq2m0bVd9kP1c4yT8nQ0w3m5h2jF6rY1o0aZ8k4u2Q=

=============== FILE: notes/branch-diff.txt ===============
diff --git a/migrations/20261105140000_create_invoices.sql b/migrations/20261105140000_create_invoices.sql
--- a/migrations/20261105140000_create_invoices.sql
+++ b/migrations/20261105140000_create_invoices.sql
@@ -5,3 +5,4 @@ CREATE TABLE "invoices" (
   "due_on" date NOT NULL,
   PRIMARY KEY ("id")
 );
+CREATE INDEX "invoices_customer_id_idx" ON "invoices" ("customer_id");
diff --git a/migrations/20261212093000_add_invoice_reminders.sql b/migrations/20261212093000_add_invoice_reminders.sql
--- a/migrations/20261212093000_add_invoice_reminders.sql
+++ b/migrations/20261212093000_add_invoice_reminders.sql
@@ -1,6 +1,6 @@
 CREATE TABLE "invoice_reminders" (
   "id" bigserial NOT NULL,
   "invoice_id" bigint NOT NULL REFERENCES "invoices" ("id"),
-  "send_at" timestamp NOT NULL,
+  "send_at" timestamptz NOT NULL,
   PRIMARY KEY ("id")
 );

=============== FILE: notes/ci-validate.log ===============
# migrations / gate / Validate  -  feature/invoice-reminders
$ atlas migrate validate --dir file://migrations --dev-url "docker://postgres/16/dev?search_path=public"
You have a checksum error in your migration directory.
This happens if you manually create or edit a migration file.
Please check your migration files and run

'atlas migrate hash'

to re-hash the contents and resolve the error

Error: checksum mismatch
Error: Process completed with exit code 1.

=============== FILE: notes/prod-status.txt ===============
# deploy / Apply  -  main @ 4be17c2, 2026-12-18 07:02 UTC
$ atlas migrate status --dir file://migrations --url "$DATABASE_URL"
Migration Status: OK
  -- Current Version: 20261201120000
  -- Next Version:    Already at latest version
  -- Executed Files:  3
  -- Pending Files:   0
