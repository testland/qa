# Release 2.10 schema change: refund method on returns

## Problem Description

Release 2.10 needs two schema changes on `returns`: a nullable
`refund_method varchar(20)` column, and an index on `returns(created_at)` for
the new returns dashboard. Please add the changelog for it following the
conventions in `docs/db-conventions.md`.

Background you may need: the PR pipeline runs `liquibase update` against a
restored copy of last night's staging database, and production is updated by
the deploy job the same way. Separately, the tenant provisioner creates every
new customer's database by running the master changelog against an empty
PostgreSQL 16 database; we onboard two or three tenants a week.

## Output Specification

- Add whatever changelog file(s) release 2.10 needs, and change
  `changelog/db.changelog-master.yaml` only if you have to.
- In your answer, show the order in which Liquibase will run the changesets on a
  brand-new tenant database after your change.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/db-conventions.md ===============
# Database change conventions

- One YAML file per release under `changelog/releases/`, named
  `<release>-<short-description>.yaml` (for example `2.8-create-returns.yaml`).
- Changeset ids are `<release>-<n>`; author is the owning team's handle.
- Every changeset has an explicit `rollback` block.
- Never edit a changeset that has shipped; add a new one.

=============== FILE: changelog/db.changelog-master.yaml ===============
databaseChangeLog:
  - includeAll:
      path: releases/
      relativeToChangelogFile: true
      errorIfMissingOrEmpty: true

=============== FILE: changelog/releases/2.0-create-customers.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 2.0-1
      author: core-team
      changes:
        - createTable:
            tableName: customers
            columns:
              - column: { name: id, type: bigint, autoIncrement: true, constraints: { primaryKey: true, nullable: false } }
              - column: { name: email, type: varchar(255), constraints: { nullable: false, unique: true } }
      rollback:
        - dropTable: { tableName: customers }

=============== FILE: changelog/releases/2.7-add-customer-loyalty.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 2.7-1
      author: growth-team
      changes:
        - addColumn:
            tableName: customers
            columns:
              - column: { name: loyalty_tier, type: varchar(20) }
      rollback:
        - dropColumn: { tableName: customers, columnName: loyalty_tier }

=============== FILE: changelog/releases/2.8-create-returns.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 2.8-1
      author: returns-team
      changes:
        - createTable:
            tableName: returns
            columns:
              - column: { name: id, type: bigint, autoIncrement: true, constraints: { primaryKey: true, nullable: false } }
              - column: { name: customer_id, type: bigint, constraints: { nullable: false, foreignKeyName: fk_returns_customer, references: customers(id) } }
              - column: { name: created_at, type: timestamptz, defaultValueComputed: now(), constraints: { nullable: false } }
      rollback:
        - dropTable: { tableName: returns }

=============== FILE: changelog/releases/2.9-add-return-reasons.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 2.9-1
      author: returns-team
      changes:
        - addColumn:
            tableName: returns
            columns:
              - column: { name: reason_code, type: varchar(32) }
      rollback:
        - dropColumn: { tableName: returns, columnName: reason_code }

=============== FILE: notes/prod-history.txt ===============
$ liquibase history   # production, 2026-12-18
- Database updated at 12/18/26 21:04. Applied 1 changeset(s):
     changelog/releases/2.9-add-return-reasons.yaml::2.9-1::returns-team
- Database updated at 11/20/26 21:02. Applied 1 changeset(s):
     changelog/releases/2.8-create-returns.yaml::2.8-1::returns-team
- Database updated at 10/30/26 21:05. Applied 1 changeset(s):
     changelog/releases/2.7-add-customer-loyalty.yaml::2.7-1::growth-team
- Database updated at 06/02/26 20:58. Applied 1 changeset(s):
     changelog/releases/2.0-create-customers.yaml::2.0-1::core-team
