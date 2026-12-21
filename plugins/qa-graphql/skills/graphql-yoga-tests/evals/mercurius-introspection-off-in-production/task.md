# SEC-88: production GraphQL answers introspection

## Problem Description

The quarterly external scan flagged SEC-88 against the partner API: a
`{ __schema { types { name } } }` request to production returns the whole
schema. We want introspection off in production builds and left on for
development, where the team uses GraphiQL and codegen against a local
instance.

The partner API is Fastify with Mercurius; `buildApp()` in `src/app.js` is
what both `src/main.js` and the tests use. The existing test file is small
and older than most of the code.

## Output Specification

1. Change `src/app.js` so production builds refuse introspection and
   development builds still allow it.
2. Add `tests/introspection.test.js` proving both, plus that an ordinary
   partner query still works in production. `npm test` must pass.
3. Note in your answer how a reviewer can see the fix is in effect.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "partner-api",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "fastify": "^5.2.0",
    "graphql": "^16.9.0",
    "mercurius": "^16.0.0"
  }
}

=============== FILE: src/schema.js ===============
export const schema = /* GraphQL */ `
  type Order { id: ID!  status: String!  total: Int! }
  type Query {
    order(id: ID!): Order
    orders(status: String, first: Int = 20): [Order!]!
  }
`;

const ORDERS = [
  { id: 'o1', status: 'open', total: 1200 },
  { id: 'o2', status: 'shipped', total: 450 },
];

export const resolvers = {
  Query: {
    order: (_p, { id }) => ORDERS.find((o) => o.id === id) ?? null,
    orders: (_p, { status, first }) =>
      ORDERS.filter((o) => !status || o.status === status).slice(0, first),
  },
};

=============== FILE: src/app.js ===============
import Fastify from 'fastify';
import mercurius from 'mercurius';
import { schema, resolvers } from './schema.js';

export function buildApp({ env = process.env.NODE_ENV ?? 'development' } = {}) {
  const app = Fastify({ logger: env !== 'test' && env !== 'production' });

  app.register(mercurius, {
    schema,
    resolvers,
    graphiql: env === 'development',
  });

  return app;
}

=============== FILE: src/main.js ===============
import { buildApp } from './app.js';

const app = buildApp();
await app.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });

=============== FILE: tests/app.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';

const app = buildApp({ env: 'test' });

test('order by id', async () => {
  const res = await app.inject({
    method: 'POST',
    url: '/graphql',
    payload: { query: '{ order(id: "o1") { id status } }' },
  });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body).data.order, { id: 'o1', status: 'open' });
});

test('orders filtered by status', async () => {
  const res = await app.inject({
    method: 'POST',
    url: '/graphql',
    payload: { query: '{ orders(status: "shipped") { id } }' },
  });
  assert.deepEqual(JSON.parse(res.body).data.orders, [{ id: 'o2' }]);
});
