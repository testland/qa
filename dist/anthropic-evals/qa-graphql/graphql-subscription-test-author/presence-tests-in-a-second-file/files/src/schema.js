import { makeExecutableSchema } from '@graphql-tools/schema';

export const schema = makeExecutableSchema({
  typeDefs: /* GraphQL */ `
    enum PresenceStatus { JOINED LEFT }
    type Presence { roomId: ID!  userId: ID!  status: PresenceStatus! }
    type Message { id: ID!  roomId: ID!  text: String! }
    type Query { health: String! }
    type Subscription {
      messageAdded(roomId: ID!): Message!
      presenceChanged(roomId: ID!): Presence!
    }
  `,
  resolvers: {
    Query: { health: () => 'ok' },
    Subscription: {
      messageAdded: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`room:${roomId}`),
        resolve: (payload) => payload,
      },
      presenceChanged: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`presence:${roomId}`),
        resolve: (payload) => payload,
      },
    },
  },
});
