# Review feed went from 180 ms to 1.4 s after the redesign

## Problem Description

Since the reviews redesign shipped, p95 on the home feed is 1.4 s, up from
180 ms. A trace of one `feed(first: 50)` request shows the reviews query, then
fifty single-row `SELECT ... FROM users WHERE id = $1` statements, one per
review. Each one is fast; fifty in a row are not.

The pricing work last month already went through this for product prices (see
`src/loaders.js`), so there is a pattern in the codebase to follow.

Users can be soft-deleted. A review by a deleted user stays in the feed and
shows "Former member" in the app, which is why `Review.author` is nullable.

## Output Specification

1. Fix the per-review user lookups in `src/`.
2. Add `tests/feed-batching.test.js` with a test that fails if the feed goes
   back to one user query per review. Keep `tests/feed.test.js` passing.
3. List anything else you changed and why in your answer.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "reviews-graph",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "@apollo/server": "^4.11.3",
    "dataloader": "^2.2.2",
    "graphql": "^16.9.0",
    "pg": "^8.13.1"
  }
}

=============== FILE: src/db.js ===============
import pg from 'pg';

const pool = new pg.Pool();
const q = async (sql, params) => (await pool.query(sql, params)).rows;

export const db = {
  reviews: {
    // Newest first. Product id and name are joined in.
    recent: (limit) => q(
      `select r.id, r.rating, r.body, r.author_id as "authorId",
              json_build_object('id', p.id, 'name', p.name) as product
         from reviews r join products p on p.id = r.product_id
        order by r.created_at desc limit $1`, [limit]),
  },
  users: {
    findById: async (id) => (await q(
      'select id, display_name as "displayName" from users where id = $1 and deleted_at is null',
      [id]))[0] ?? null,
    // Rows come back in primary-key order. Deleted users are left out.
    findByIds: (ids) => q(
      `select id, display_name as "displayName" from users
        where id = any($1) and deleted_at is null order by id`, [ids]),
  },
  prices: {
    // Member and standard tiers see different prices: [{ productId, amount }].
    forTier: (tier, productIds) => q(
      'select product_id as "productId", amount from prices where tier = $1 and product_id = any($2)',
      [tier, productIds]),
  },
};

=============== FILE: src/loaders.js ===============
import DataLoader from 'dataloader';

// Prices were the hot spot in the October profile. Batching them took the
// product grid from 40 queries to 1.
let priceLoader;

export function getPriceLoader(db, viewer) {
  if (!priceLoader) {
    priceLoader = new DataLoader(async (productIds) => {
      const rows = await db.prices.forTier(viewer.tier, [...productIds]);
      return productIds.map((id) => rows.find((r) => r.productId === id)?.amount ?? null);
    });
  }
  return priceLoader;
}

=============== FILE: src/schema.js ===============
import { getPriceLoader } from './loaders.js';

export const typeDefs = `#graphql
  type User { id: ID!  displayName: String! }
  type Product { id: ID!  name: String!  price: Int }
  type Review { id: ID!  rating: Int!  body: String!  author: User  product: Product! }
  type Query { feed(first: Int = 20): [Review!]! }
`;

export const resolvers = {
  Query: {
    feed: (_p, { first }, ctx) => ctx.db.reviews.recent(Math.min(first, 50)),
  },
  Review: {
    author: (review, _a, ctx) => ctx.db.users.findById(review.authorId),
  },
  Product: {
    price: (product, _a, ctx) => getPriceLoader(ctx.db, ctx.viewer).load(product.id),
  },
};

=============== FILE: src/server.js ===============
import { ApolloServer } from '@apollo/server';
import { typeDefs, resolvers } from './schema.js';
import { db } from './db.js';

export function buildServer() {
  return new ApolloServer({ typeDefs, resolvers });
}

// Passed to expressMiddleware(server, { context: contextFor }) in src/main.js.
export async function contextFor({ req }) {
  const tier = req.headers['x-member-tier'] === 'member' ? 'member' : 'standard';
  return { db, viewer: { id: req.headers['x-user-id'] ?? null, tier } };
}

=============== FILE: tests/feed.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

const USERS = { u2: 'Priya', u7: 'Marco' }; // u3 is soft-deleted
const stubDb = {
  reviews: {
    recent: async () => [
      { id: 'r1', rating: 5, body: 'Great', authorId: 'u7', product: { id: 'p1', name: 'Kettle' } },
      { id: 'r2', rating: 3, body: 'Ok', authorId: 'u2', product: { id: 'p2', name: 'Toaster' } },
      { id: 'r3', rating: 1, body: 'Broke', authorId: 'u3', product: { id: 'p1', name: 'Kettle' } },
    ],
  },
  users: {
    findById: async (id) => (USERS[id] ? { id, displayName: USERS[id] } : null),
    findByIds: async (ids) =>
      [...ids].sort().filter((id) => USERS[id]).map((id) => ({ id, displayName: USERS[id] })),
  },
  prices: { forTier: async (_tier, ids) => ids.map((id) => ({ productId: id, amount: 999 })) },
};

test('feed shows each review with its author, or none for deleted users', async () => {
  const res = await buildServer().executeOperation(
    { query: '{ feed(first: 3) { id author { displayName } } }' },
    { contextValue: { db: stubDb, viewer: { id: 'u2', tier: 'standard' } } },
  );
  const feed = res.body.singleResult.data.feed;
  assert.deepEqual(feed.map((r) => r.author?.displayName ?? null), ['Marco', 'Priya', null]);
});
