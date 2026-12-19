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
