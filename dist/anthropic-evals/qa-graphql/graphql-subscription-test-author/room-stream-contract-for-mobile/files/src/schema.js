import { makeExecutableSchema } from '@graphql-tools/schema';
import { users } from './users.js';

export const schema = makeExecutableSchema({
  typeDefs: /* GraphQL */ `
    enum MessageKind { USER SYSTEM }
    type User { id: ID!  name: String! }
    type Message { id: ID!  kind: MessageKind!  text: String!  author: User }
    type Query { health: String! }
    type Subscription { messageAdded(roomId: ID!): Message! }
  `,
  resolvers: {
    Query: { health: () => 'ok' },
    Message: { author: (message) => users.byId(message.authorId) },
    Subscription: {
      messageAdded: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`room:${roomId}`),
        resolve: (payload) => payload,
      },
    },
  },
});
