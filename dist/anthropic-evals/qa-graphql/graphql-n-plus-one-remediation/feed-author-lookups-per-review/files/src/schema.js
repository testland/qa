import { getPriceLoader } from './loaders.js';

export const typeDefs = `#graphql
  type User { id: ID!  displayName: String! }
  type Product { id: ID!  name: String!  price: Int }
  type Review { id: ID!  rating: Int!  body: String!  author: User  product: Product! }
  type Query { feed(first: Int = 20): [Review!]! }
`;

export const resolvers = {
  Query: {
    feed: (_p, { first }, ctx) => ctx.db.reviews.recent(Math.min(first, 50)),
  },
  Review: {
    author: (review, _a, ctx) => ctx.db.users.findById(review.authorId),
  },
  Product: {
    price: (product, _a, ctx) => getPriceLoader(ctx.db, ctx.viewer).load(product.id),
  },
};
