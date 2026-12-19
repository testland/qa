import { ApolloServer } from '@apollo/server';
import { typeDefs, resolvers } from './schema.js';
import { paymentsClient } from './clients/payments.js';
import { db } from './db.js';

export function buildServer() {
  return new ApolloServer({ typeDefs, resolvers });
}

export async function contextFor({ req }) {
  return {
    db,
    payments: paymentsClient({ token: process.env.PAYMENTS_TOKEN }),
    staffId: req.headers['x-staff-id'],
  };
}
