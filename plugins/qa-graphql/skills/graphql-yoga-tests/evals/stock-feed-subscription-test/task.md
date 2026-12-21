# Warehouse dashboard: test the stockChanged feed

## Problem Description

The warehouse dashboard keeps a live stock board open all shift and listens to
`stockChanged(sku)`. Twice this month it showed a SKU going 12 -> 7 -> 9 when
the floor had done 12 -> 9 -> 7, and once it showed another SKU's adjustment
on the wrong row. We fixed the publisher, but there is no test anywhere on the
subscription, only on the query and the mutation (`tests/stock.test.js`).

Add the test: two adjustments to the same SKU reach a subscriber of that SKU
in the order they were made, and an adjustment to a different SKU does not
reach it. It runs in CI with the rest of the suite.

## Output Specification

Add `tests/stock-feed.test.js`. Keep `tests/stock.test.js` as it is. You may
add dev dependencies to `package.json` if you need them. Do not change
`src/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "warehouse-graph",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "graphql": "^16.9.0",
    "graphql-yoga": "^6.2.0"
  }
}

=============== FILE: src/inventory.js ===============
export function createInventory(seed = { 'SKU-100': 12, 'SKU-200': 40 }) {
  const onHand = new Map(Object.entries(seed));
  return {
    get: (sku) => onHand.get(sku) ?? 0,
    adjust(sku, delta) {
      const next = (onHand.get(sku) ?? 0) + delta;
      onHand.set(sku, next);
      return next;
    },
  };
}

=============== FILE: src/yoga.js ===============
import { createYoga, createSchema, createPubSub } from 'graphql-yoga';
import { createInventory } from './inventory.js';

const typeDefs = /* GraphQL */ `
  type StockLevel { sku: String!  onHand: Int!  delta: Int! }
  type Query { stock(sku: String!): Int! }
  type Mutation { adjustStock(sku: String!, delta: Int!): StockLevel! }
  type Subscription { stockChanged(sku: String!): StockLevel! }
`;

export function buildYoga({ inventory = createInventory() } = {}) {
  const pubsub = createPubSub();

  const resolvers = {
    Query: { stock: (_p, { sku }) => inventory.get(sku) },
    Mutation: {
      adjustStock: (_p, { sku, delta }) => {
        const level = { sku, onHand: inventory.adjust(sku, delta), delta };
        pubsub.publish('stock:changed', sku, level);
        return level;
      },
    },
    Subscription: {
      stockChanged: {
        subscribe: (_p, { sku }) => pubsub.subscribe('stock:changed', sku),
        resolve: (level) => level,
      },
    },
  };

  return createYoga({ schema: createSchema({ typeDefs, resolvers }) });
}

=============== FILE: tests/stock.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildYoga } from '../src/yoga.js';

async function gql(yoga, query, variables) {
  const res = await yoga.fetch('http://yoga/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

test('stock query returns the on-hand count', async () => {
  const body = await gql(buildYoga(), '{ stock(sku: "SKU-100") }');
  assert.deepEqual(body, { data: { stock: 12 } });
});

test('adjustStock applies the delta', async () => {
  const yoga = buildYoga();
  const body = await gql(
    yoga,
    'mutation ($sku: String!, $d: Int!) { adjustStock(sku: $sku, delta: $d) { onHand } }',
    { sku: 'SKU-100', d: -3 },
  );
  assert.equal(body.data.adjustStock.onHand, 9);
});
