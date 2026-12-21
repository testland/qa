# Schema check blocks the PR that retires our deprecated Product fields

## Problem Description

PR #2417 retires the three `Product` fields we deprecated in March -
`legacySku`, `thumbnailUrl` and `price` (replaced by `pricing`). The sunset
date was 1 September and the web, iOS and Android teams have all confirmed
they stopped querying them. The schema check on the PR is red; its log is in
`ci/pr-2417-schema-diff.log`.

We'll have one of these every quarter, so I don't want to override the check
each time. Please change the check so that removing a field we have deprecated
no longer fails it, while removing or breaking anything else still does. After
that, #2417 should go through.

`schema.main.graphql` is the schema on main; `schema.graphql` is the PR's.

## Output Specification

- Update `.github/workflows/graphql-diff.yml`.
- Write `docs/schema-check.md` for the team: what the check now lets through,
  what it still blocks, and what happens to #2417.

## Input Files

Extract the following files before beginning.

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

=============== FILE: schema.main.graphql ===============
type Query {
  product(id: ID!): Product
  products(first: Int = 20, after: String): ProductConnection!
}

type ProductConnection {
  nodes: [Product!]!
  endCursor: String
}

type Money {
  amount: Int!
  currency: String!
}

type Pricing {
  list: Money!
  sale: Money
}

type Product {
  id: ID!
  name: String!
  legacySku: String @deprecated(reason: "Use sku. Removed after 2026-09-01.")
  sku: String!
  thumbnailUrl: String @deprecated(reason: "Use images. Removed after 2026-09-01.")
  images: [String!]!
  "DEPRECATED: use pricing. Removed after 2026-09-01."
  price: Money!
  pricing: Pricing!
}

=============== FILE: schema.graphql ===============
type Query {
  product(id: ID!): Product
  products(first: Int = 20, after: String): ProductConnection!
}

type ProductConnection {
  nodes: [Product!]!
  endCursor: String
}

type Money {
  amount: Int!
  currency: String!
}

type Pricing {
  list: Money!
  sale: Money
}

type Product {
  id: ID!
  name: String!
  sku: String!
  images: [String!]!
  pricing: Pricing!
}

=============== FILE: ci/pr-2417-schema-diff.log ===============
Run npx @graphql-inspector/cli diff /tmp/schema-base.graphql schema.graphql
[log] 
Detected the following changes (3) between schemas:

[log] ✖  Object field 'Product.legacySku' (deprecated) was removed
[log] ✖  Object field 'Product.price' was removed
[log] ✖  Object field 'Product.thumbnailUrl' (deprecated) was removed
[error] Detected 3 breaking changes
Error: Process completed with exit code 1.

=============== FILE: docs/deprecations.md ===============
# Deprecations

| field                 | announced  | sunset     | replacement |
|-----------------------|------------|------------|-------------|
| Product.legacySku     | 2026-03-02 | 2026-09-01 | sku         |
| Product.thumbnailUrl  | 2026-03-02 | 2026-09-01 | images      |
| Product.price         | 2026-03-02 | 2026-09-01 | pricing     |

All three were announced in the March API changelog and the client teams
confirmed removal of their usages by 2026-08-20.
