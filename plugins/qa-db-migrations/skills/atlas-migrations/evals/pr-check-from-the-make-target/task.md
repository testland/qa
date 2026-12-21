# Run `make db-check` as a required PR check before staging applies

## Problem Description

We have run the migration checks by hand since we adopted Atlas: everyone is
supposed to run `make db-check` before pushing a change under `migrations/`. People
forget, and twice this quarter something reached staging that the check would
have flagged. I want the same checks to run on every pull request that touches
`migrations/`, and I want the branch protection rule to be able to require them.

The staging apply workflow currently runs on every push to `main`. It should
only apply what has passed those checks.

We have Atlas Pro; the CI token is in the `ATLAS_CLOUD_TOKEN` secret and the
deploy workflow already uses it. The branch I am on right now
(`chore/customer-cleanup`) will be the first PR to go through the new check.

## Output Specification

- Add or change the GitHub Actions workflow(s) under `.github/workflows/` so the
  PR check runs the checks from `make db-check`, can be marked required, and
  blocks the merge when it fails.
- Make the staging apply run only after the checks have passed.

## Input Files

Extract the following files before beginning.

=============== FILE: Makefile ===============
DEV_URL ?= docker://postgres/16/dev?search_path=public
MIGRATIONS := file://migrations

.PHONY: db-check db-new

db-check: ## run before pushing anything under migrations/
	atlas migrate validate --dir $(MIGRATIONS) --dev-url "$(DEV_URL)"
	atlas migrate lint --dir $(MIGRATIONS) --dev-url "$(DEV_URL)" --latest 1

db-new: ## make db-new name=add_something
	atlas migrate new $(name) --dir $(MIGRATIONS)

=============== FILE: .github/workflows/deploy-staging-db.yml ===============
name: deploy-staging-db
on:
  push:
    branches: [main]
    paths: ["migrations/**"]

jobs:
  apply:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ariga/setup-atlas@v0
        with:
          cloud-token: ${{ secrets.ATLAS_CLOUD_TOKEN }}
      - name: Apply to staging
        run: |
          atlas migrate apply --dir file://migrations \
            --url "${{ secrets.STAGING_DATABASE_URL }}"

=============== FILE: migrations/20261002101000_create_customers.sql ===============
CREATE TABLE "customers" (
  "id" bigserial NOT NULL,
  "email" text NOT NULL,
  "fax" text NULL,
  PRIMARY KEY ("id")
);

=============== FILE: migrations/20261119150000_add_customers_phone.sql ===============
ALTER TABLE "customers" ADD COLUMN "phone" text NULL;

=============== FILE: migrations/20261216094500_drop_customers_fax.sql ===============
ALTER TABLE "customers" DROP COLUMN "fax";

=============== FILE: migrations/20261216101500_add_customers_tier.sql ===============
ALTER TABLE "customers" ADD COLUMN "tier" text NULL;

=============== FILE: migrations/atlas.sum ===============
h1:r4o7m1Qx0bVt2kPq9n3wY6d8cJ5f1zH0aL2sE4uG7iM=
20261002101000_create_customers.sql h1:Xb3n0q2Vw9mK1t7cP4yQ8d6sJ0f5hR2lA1zE3uG9iNo=
20261119150000_add_customers_phone.sql h1:Lq8m2b0Xv4nT9c1kP7wQ3d5sJ6f0hY2zA8rE1uG4iKm=
20261216094500_drop_customers_fax.sql h1:Pz1n4q7Vw0mK9t2cB5yQ3d8sJ6f1hR0lA4zE7uG2iMx=
20261216101500_add_customers_tier.sql h1:Fh6m3b9Xv1nT0c4kP2wQ8d7sJ5f3hY1zA6rE9uG0iLs=

=============== FILE: notes/branch.txt ===============
$ git log --oneline main..chore/customer-cleanup
a91c0de add customers.tier
5d2e7b1 drop unused customers.fax

$ git diff --stat main..chore/customer-cleanup
 migrations/20261216094500_drop_customers_fax.sql | 1 +
 migrations/20261216101500_add_customers_tier.sql | 1 +
 migrations/atlas.sum                             | 4 +++-
 3 files changed, 5 insertions(+), 1 deletion(-)
