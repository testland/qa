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
