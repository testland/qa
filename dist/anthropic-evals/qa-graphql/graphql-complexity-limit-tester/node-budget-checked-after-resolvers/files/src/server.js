import { ApolloServer } from '@apollo/server';
import { typeDefs, resolvers } from './schema.js';
import { nodeBudget } from './plugins/node-budget.js';

export function buildServer() {
  return new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [nodeBudget({ maxNodes: 2000 })],
  });
}
