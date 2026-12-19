export const typeDefs = `#graphql
  type PaymentMethod { id: ID!  brand: String!  last4: String!  expMonth: Int!  expYear: Int! }
  type Account {
    id: ID!
    name: String!
    plan: String!
    paymentMethod: PaymentMethod
  }
  type Query { accounts(page: Int = 1): [Account!]! }
`;

export const resolvers = {
  Query: {
    accounts: (_p, { page }, ctx) => ctx.db.accounts.page(page, 100),
  },
  Account: {
    paymentMethod: (account, _a, ctx) =>
      account.paymentMethodId ? ctx.payments.getPaymentMethod(account.paymentMethodId) : null,
  },
};
