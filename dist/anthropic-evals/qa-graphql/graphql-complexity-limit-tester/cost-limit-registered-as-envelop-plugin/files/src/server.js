import { ApolloServer } from '@apollo/server';
import depthLimit from 'graphql-depth-limit';
import { costLimitPlugin } from '@escape.tech/graphql-armor-cost-limit';
import { typeDefs, resolvers } from './schema.js';

export function buildServer() {
  return new ApolloServer({
    typeDefs,
    resolvers,
    validationRules: [depthLimit(8)],
    plugins: [costLimitPlugin({ maxCost: 1000, exposeLimits: false })],
  });
}
