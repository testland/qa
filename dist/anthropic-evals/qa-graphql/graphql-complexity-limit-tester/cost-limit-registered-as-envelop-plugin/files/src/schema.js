export const typeDefs = `#graphql
  type Seller { id: ID!  name: String!  listings(first: Int!): [Listing!]! }

  type Listing {
    id: ID!
    title: String!
    price: Int!
    seller: Seller!
    similar(first: Int!): [Listing!]!
  }

  type Query {
    listing(id: ID!): Listing
    browse(category: String!, first: Int!): [Listing!]!
  }
`;

const listing = (id) => ({ id, title: `Listing ${id}`, price: 2500, sellerId: 's1' });

export const resolvers = {
  Query: {
    listing: (_p, { id }) => listing(id),
    browse: (_p, { first }) => Array.from({ length: first }, (_, i) => listing(`l${i}`)),
  },
  Listing: {
    seller: () => ({ id: 's1', name: 'Harbor Goods' }),
    similar: (_p, { first }) => Array.from({ length: first }, (_, i) => listing(`m${i}`)),
  },
  Seller: {
    listings: (_p, { first }) => Array.from({ length: first }, (_, i) => listing(`n${i}`)),
  },
};
