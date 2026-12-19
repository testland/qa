# Admin-only schema changes keep failing the schema check

## Problem Description

Every PR that reshapes the `InternalAdmin*` types fails the GraphQL schema
check, and every time someone has to argue it through review. Those types are
only used by the admin console, which lives in this repo (`apps/admin`) and
deploys from the same commit as the API, and the gateway's persisted-query
allowlist stops anything else from querying them (`docs/admin-console.md`).
Breaking them is never a problem for anyone.

A teammate suggested piping the diff through `grep -v InternalAdmin`. That feels
like a hack to me, but I do want the outcome: changes to the `InternalAdmin*`
types should no longer fail the check, and anything else that breaks clients
still should. Once that's in, tell me whether #2388 (log in
`ci/pr-2388-schema-diff.log`) is safe to merge.

## Output Specification

- Update `.github/workflows/graphql-diff.yml` and add any file it needs.
- Add a test for anything you write that can run under `npm test`.
- In your answer, give the verdict on #2388 and why.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-graph",
  "version": "9.14.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: .github/workflows/graphql-diff.yml ===============
name: graphql-schema-diff

on:
  pull_request:
    paths:
      - 'schema.graphql'

jobs:
  inspector:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0

      - uses: actions/setup-node@v4
        with:
          node-version: '22'

      - name: Extract base schema
        run: git show "$(git merge-base origin/main HEAD)":schema.graphql > /tmp/schema-base.graphql

      - name: Diff
        run: npx @graphql-inspector/cli diff /tmp/schema-base.graphql schema.graphql

=============== FILE: schema.graphql ===============
type Query {
  product(id: ID!): Product
  searchProducts(query: String!, limit: Int!): [Product!]!
  internalAdmin: InternalAdminQuery
}

type Product {
  id: ID!
  name: String!
  sku: String!
}

type InternalAdminQuery {
  users(first: Int = 50): [InternalAdminUser!]!
}

type InternalAdminUser {
  id: ID!
  email: String!
  role: String!
}

=============== FILE: ci/pr-2388-schema-diff.log ===============
Run npx @graphql-inspector/cli diff /tmp/schema-base.graphql schema.graphql
[log] 
Detected the following changes (4) between schemas:

[log] ✖  Type 'InternalAdminAuditEntry' was removed
[log] ✖  Object field 'InternalAdminQuery.auditLog' was removed
[log] ✖  Object field 'InternalAdminUser.lastLoginIp' was removed
[log] ✖  Argument 'Query.searchProducts(limit:)' changed type from 'Int' to 'Int!'
[error] Detected 4 breaking changes
Error: Process completed with exit code 1.

=============== FILE: docs/admin-console.md ===============
# Admin console

- Lives in `apps/admin`, built and deployed from the same commit as the API.
- Talks to the API through `Query.internalAdmin` only.
- The gateway runs a persisted-query allowlist: operations that select
  `internalAdmin` are only accepted from the admin console's operation set,
  so no external client can depend on the `InternalAdmin*` types.
- Everything else in the schema is public: web, iOS, Android and about
  forty partner integrations query it.
