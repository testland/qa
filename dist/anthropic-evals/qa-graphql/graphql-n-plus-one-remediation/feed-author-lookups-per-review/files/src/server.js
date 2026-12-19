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
