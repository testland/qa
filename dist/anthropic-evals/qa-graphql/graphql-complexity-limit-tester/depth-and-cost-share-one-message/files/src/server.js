import { ApolloServer } from '@apollo/server';
import { ApolloArmor } from '@escape.tech/graphql-armor';
import { typeDefs, resolvers } from './schema.js';
import { armorConfig } from './armor-config.js';

export function buildServer(config = armorConfig) {
  const armor = new ApolloArmor(config);
  return new ApolloServer({ typeDefs, resolvers, ...armor.protect() });
}
