export const typeDefs = `#graphql
  type Review { id: ID!  rating: Int!  body: String!  author: Shopper! }
  type Shopper { id: ID!  name: String!  reviews(first: Int!): [Review!]! }
  type Brand { id: ID!  name: String!  products(first: Int!): [Product!]! }

  type Product {
    id: ID!
    name: String!
    price: Int!
    brand: Brand!
    reviews(first: Int!): [Review!]!
    related(first: Int!): [Product!]!
  }

  type Query {
    product(id: ID!): Product
    search(term: String!, first: Int!): [Product!]!
  }
`;

const product = (id) => ({ id, name: `Product ${id}`, price: 1999, brandId: 'b1' });
const review = (id) => ({ id, rating: 4, body: 'Fine.', authorId: 's1' });

export const resolvers = {
  Query: {
    product: (_p, { id }) => product(id),
    search: (_p, { first }) => Array.from({ length: first }, (_, i) => product(`p${i}`)),
  },
  Product: {
    brand: () => ({ id: 'b1', name: 'Acme' }),
    reviews: (_p, { first }) => Array.from({ length: first }, (_, i) => review(`r${i}`)),
    related: (_p, { first }) => Array.from({ length: first }, (_, i) => product(`q${i}`)),
  },
  Review: { author: () => ({ id: 's1', name: 'Sam' }) },
  Shopper: {
    reviews: (_p, { first }) => Array.from({ length: first }, (_, i) => review(`r${i}`)),
  },
  Brand: {
    products: (_p, { first }) => Array.from({ length: first }, (_, i) => product(`b${i}`)),
  },
};
