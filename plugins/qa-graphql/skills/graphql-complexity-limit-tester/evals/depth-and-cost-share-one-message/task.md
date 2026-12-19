# Audit evidence for GQL-03 and GQL-04

## Problem Description

The external audit's control list has two separate lines for the storefront
API:

- GQL-03: operation depth is capped at 8.
- GQL-04: operation cost is capped at 400.

The auditor wants one passing automated test per control, attached to the
control it proves, plus evidence that ordinary storefront queries are not
affected. Both limits come from graphql-armor, configured in
`src/armor-config.js`. Security asked for `exposeLimits: false` last quarter
so that a rejected client learns nothing about the thresholds; that stays.

Today `tests/limits.test.js` has one test that sends a nasty query and checks
it bounces, and one that checks the product page query still works. The
auditor will not accept the first one for either control.

## Output Specification

1. Add the tests for GQL-03 and GQL-04 to `tests/limits.test.js` (keep the
   existing storefront test).
2. Write `docs/audit-gql-limits.md` mapping each control to the test that
   proves it, with one sentence on why that test proves that control.
3. Do not change anything under `src/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "storefront-graph",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "@apollo/server": "^4.11.3",
    "@escape.tech/graphql-armor": "^3.1.0",
    "graphql": "^16.9.0"
  }
}

=============== FILE: src/armor-config.js ===============
// Values agreed with security, 2026-08. Do not change without a ticket.
export const armorConfig = {
  maxDepth: { n: 8, exposeLimits: false },
  costLimit: { maxCost: 400, exposeLimits: false },
  maxAliases: { n: 10, exposeLimits: false },
  maxTokens: { n: 800, exposeLimits: false },
  maxDirectives: { n: 20, exposeLimits: false },
};

=============== FILE: src/schema.js ===============
export const typeDefs = `#graphql
  type Review { id: ID!  rating: Int!  body: String!  author: Shopper! }
  type Shopper { id: ID!  name: String!  reviews(first: Int!): [Review!]! }
  type Brand { id: ID!  name: String!  products(first: Int!): [Product!]! }

  type Product {
    id: ID!
    name: String!
    price: Int!
    brand: Brand!
    reviews(first: Int!): [Review!]!
    related(first: Int!): [Product!]!
  }

  type Query {
    product(id: ID!): Product
    search(term: String!, first: Int!): [Product!]!
  }
`;

const product = (id) => ({ id, name: `Product ${id}`, price: 1999, brandId: 'b1' });
const review = (id) => ({ id, rating: 4, body: 'Fine.', authorId: 's1' });

export const resolvers = {
  Query: {
    product: (_p, { id }) => product(id),
    search: (_p, { first }) => Array.from({ length: first }, (_, i) => product(`p${i}`)),
  },
  Product: {
    brand: () => ({ id: 'b1', name: 'Acme' }),
    reviews: (_p, { first }) => Array.from({ length: first }, (_, i) => review(`r${i}`)),
    related: (_p, { first }) => Array.from({ length: first }, (_, i) => product(`q${i}`)),
  },
  Review: { author: () => ({ id: 's1', name: 'Sam' }) },
  Shopper: {
    reviews: (_p, { first }) => Array.from({ length: first }, (_, i) => review(`r${i}`)),
  },
  Brand: {
    products: (_p, { first }) => Array.from({ length: first }, (_, i) => product(`b${i}`)),
  },
};

=============== FILE: src/server.js ===============
import { ApolloServer } from '@apollo/server';
import { ApolloArmor } from '@escape.tech/graphql-armor';
import { typeDefs, resolvers } from './schema.js';
import { armorConfig } from './armor-config.js';

export function buildServer(config = armorConfig) {
  const armor = new ApolloArmor(config);
  return new ApolloServer({ typeDefs, resolvers, ...armor.protect() });
}

=============== FILE: tests/limits.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

const server = buildServer();

test('abusive query is refused', async () => {
  const query = `{
    search(term: "a", first: 50) { name related(first: 20) { name brand {
      products(first: 20) { name reviews(first: 20) { body author {
        reviews(first: 20) { rating author { name } } } } } } } }
  }`;
  const res = await server.executeOperation({ query });
  assert.equal(res.body.singleResult.errors?.[0].extensions.code, 'BAD_USER_INPUT');
});

test('product page query still works', async () => {
  const query = `{ product(id: "p1") { name price brand { name }
    reviews(first: 5) { rating body author { name } } } }`;
  const res = await server.executeOperation({ query });
  assert.equal(res.body.singleResult.errors, undefined);
  assert.equal(res.body.singleResult.data.product.reviews.length, 5);
});
