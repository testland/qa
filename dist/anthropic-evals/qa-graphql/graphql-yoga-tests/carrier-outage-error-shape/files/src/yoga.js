import { createYoga, createSchema } from 'graphql-yoga';
import { GraphQLError } from 'graphql';

const typeDefs = /* GraphQL */ `
  type Tracking { status: String!  eta: String }
  type Shipment { id: ID!  trackingCode: String!  tracking: Tracking }
  type Query { shipment(id: ID!): Shipment }
  type Mutation { cancelShipment(id: ID!): Shipment! }
`;

export function buildYoga({ carrier, shipments }) {
  const resolvers = {
    Query: { shipment: (_p, { id }) => shipments.get(id) ?? null },
    Shipment: { tracking: (s) => carrier.track(s.trackingCode) },
    Mutation: {
      cancelShipment: (_p, { id }) => {
        const s = shipments.get(id);
        if (s.dispatched) {
          throw new GraphQLError('This shipment is already with the carrier and cannot be cancelled.', {
            extensions: { code: 'ALREADY_DISPATCHED' },
          });
        }
        shipments.delete(id);
        return s;
      },
    },
  };
  return createYoga({ schema: createSchema({ typeDefs, resolvers }) });
}
