import { makeExecutableSchema } from '@graphql-tools/schema';

export const schema = makeExecutableSchema({
  typeDefs: /* GraphQL */ `
    type Message { id: ID!  roomId: ID!  text: String!  authorId: ID! }
    type Query { health: String! }
    type Subscription { messageAdded(roomId: ID!): Message! }
  `,
  resolvers: {
    Query: { health: () => 'ok' },
    Subscription: {
      messageAdded: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`room:${roomId}`),
        resolve: (payload) => payload,
      },
    },
  },
});
