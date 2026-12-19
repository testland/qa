export const schema = /* GraphQL */ `
  type Order { id: ID!  status: String!  total: Int! }
  type Query {
    order(id: ID!): Order
    orders(status: String, first: Int = 20): [Order!]!
  }
`;

const ORDERS = [
  { id: 'o1', status: 'open', total: 1200 },
  { id: 'o2', status: 'shipped', total: 450 },
];

export const resolvers = {
  Query: {
    order: (_p, { id }) => ORDERS.find((o) => o.id === id) ?? null,
    orders: (_p, { status, first }) =>
      ORDERS.filter((o) => !status || o.status === status).slice(0, first),
  },
};
