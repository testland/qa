export const typeDefs = `#graphql
  type OrderLine { sku: String!  qty: Int!  price: Int! }

  type Order {
    id: ID!
    placedAt: String!
    total: Int!
    lines(first: Int!): [OrderLine!]!
  }

  type Customer {
    id: ID!
    name: String!
    orders(first: Int!): [Order!]!
  }

  type Query {
    customer(id: ID!): Customer
  }
`;

export const resolvers = {
  Query: {
    customer: (_p, { id }, ctx) => ctx.repo.customerById(id),
  },
  Customer: {
    orders: (customer, { first }, ctx) => ctx.repo.ordersFor(customer.id, first),
  },
  Order: {
    lines: (order, { first }, ctx) => ctx.repo.linesFor(order.id, first),
  },
};
