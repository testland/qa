# Android crashed on a new order status and the schema check was green

## Problem Description

PR #2291 added `PARTIALLY_REFUNDED` to `OrderStatus` so support could see
partial refunds. Within an hour of the deploy, Android 4.12-4.18 crashed for
every customer with a partially refunded order (INC-3120). The schema check on
#2291 was green - its log is in `ci/pr-2291-schema-diff.log`.

Two questions. Was the check broken, or did it do what it was set up to do?
And make it catch this kind of change from now on. Old Android versions stay
in the wild for about six months, so I would rather the check over-blocks than
let another one of these through; the API team can live with extra red builds
on schema PRs.

`docs/clients.md` has what each client does with the schema.

## Output Specification

- Update `.github/workflows/graphql-diff.yml` (add any file it needs).
- Write `docs/INC-3120-schema-check.md`: what the check did on #2291 and why,
  what you changed, and what kinds of change will now fail the check that did
  not before.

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

=============== FILE: ci/pr-2291-schema-diff.log ===============
Run npx @graphql-inspector/cli diff /tmp/schema-base.graphql schema.graphql
[log] 
Detected the following changes (2) between schemas:

[log] ⚠  Enum value 'OrderStatus.PARTIALLY_REFUNDED' was added
[log] ✔  Object field 'Order.refundedAmount' was added
[success] No breaking changes detected

=============== FILE: schema.graphql ===============
type Query {
  order(id: ID!): Order
  orders(first: Int = 20, after: String): [Order!]!
}

enum OrderStatus {
  PLACED
  PAID
  SHIPPED
  DELIVERED
  REFUNDED
  PARTIALLY_REFUNDED
}

type Shipped { at: String!, carrier: String! }
type Delivered { at: String! }
type Refunded { at: String!, amount: Int! }

union TimelineEvent = Shipped | Delivered | Refunded

type Order {
  id: ID!
  status: OrderStatus!
  total: Int!
  refundedAmount: Int
  timeline: [TimelineEvent!]!
}

=============== FILE: docs/clients.md ===============
# Schema clients

| client  | versions in use        | how it reads the schema |
|---------|------------------------|-------------------------|
| web     | always latest          | TypeScript codegen; unknown enum values render as "Other". |
| iOS     | 7.x (forced updates)   | Apollo iOS; unknown enum values map to `.unknown`, unknown union members are skipped. |
| Android | 4.12-4.21, ~6 months tail | Hand-written mapping: `enumValueOf<OrderStatus>(raw)` for enums and `when (event.__typename)` with `else -> error("unknown timeline event")` for unions. 4.19+ tolerate unknown enum values; unknown union members still throw in every version. |
