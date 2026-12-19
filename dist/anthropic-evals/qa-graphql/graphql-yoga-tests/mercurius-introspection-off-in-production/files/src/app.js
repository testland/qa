import Fastify from 'fastify';
import mercurius from 'mercurius';
import { schema, resolvers } from './schema.js';

export function buildApp({ env = process.env.NODE_ENV ?? 'development' } = {}) {
  const app = Fastify({ logger: env !== 'test' && env !== 'production' });

  app.register(mercurius, {
    schema,
    resolvers,
    graphiql: env === 'development',
  });

  return app;
}
