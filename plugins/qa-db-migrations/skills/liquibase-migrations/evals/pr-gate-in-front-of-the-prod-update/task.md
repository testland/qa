# Add a PR gate for changelog changes and put it in front of the prod update

## Problem Description

Right now the only thing that ever runs our changelog is the production deploy
job in `.github/workflows/db-deploy.yml`. Twice this quarter a changeset failed
for the first time in production: once a typo in a column name, once a
changeset whose rollback had never worked, which we found out during an
incident when we tried to use it.

I want a pull request check that runs the changelog against a throwaway
PostgreSQL 16 and proves that every changeset can be rolled back and re-applied,
and I want the production job to run the same pre-checks against production
before it updates anything, so a broken changelog stops before the first
changeset runs. Use the same Liquibase image version the deploy job uses.

## Output Specification

- Add `.github/workflows/db-pr.yml` for pull requests that touch `changelog/`.
- Change `.github/workflows/db-deploy.yml` so the production update only runs
  after the pre-checks pass.
- Both jobs must fail at the first failing command.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/db-deploy.yml ===============
name: db-deploy
on:
  push:
    branches: [main]
    paths: ["changelog/**"]

jobs:
  update:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v4
      - name: Liquibase update
        run: |
          docker run --rm -v "$PWD/changelog:/liquibase/changelog" \
            liquibase/liquibase:4.31.1 \
            --url="${{ vars.PROD_DB_URL }}" \
            --username=deployer \
            --password="${{ secrets.PROD_DB_PASSWORD }}" \
            --changelog-file=changelog/db.changelog-master.yaml \
            update

=============== FILE: changelog/db.changelog-master.yaml ===============
databaseChangeLog:
  - include: { file: changelog/releases/3.1-create-invoices.yaml }
  - include: { file: changelog/releases/3.2-invoice-due-date.yaml }

=============== FILE: changelog/releases/3.1-create-invoices.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 3.1-1
      author: billing-team
      changes:
        - createTable:
            tableName: invoices
            columns:
              - column: { name: id, type: bigint, autoIncrement: true, constraints: { primaryKey: true, nullable: false } }
              - column: { name: amount_cents, type: bigint, constraints: { nullable: false } }
      rollback:
        - dropTable: { tableName: invoices }

=============== FILE: changelog/releases/3.2-invoice-due-date.yaml ===============
databaseChangeLog:
  - changeSet:
      id: 3.2-1
      author: billing-team
      changes:
        - addColumn:
            tableName: invoices
            columns:
              - column: { name: due_on, type: date }
      rollback:
        - dropColumn: { tableName: invoices, columnName: due_on }
