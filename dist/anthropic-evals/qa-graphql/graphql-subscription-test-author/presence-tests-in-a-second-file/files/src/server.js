import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/use/ws';
import { schema } from './schema.js';
import { createPubSub } from './pubsub.js';

export async function startServer({ port = 0 } = {}) {
  const pubsub = createPubSub();
  const httpServer = createServer();
  const wss = new WebSocketServer({ server: httpServer, path: '/graphql' });
  const gql = useServer({ schema, context: () => ({ pubsub }) }, wss);

  await new Promise((resolve) => httpServer.listen(port, resolve));
  const { port: bound } = httpServer.address();

  return {
    port: bound,
    pubsub,
    async close() {
      await gql.dispose();
      await new Promise((resolve) => httpServer.close(resolve));
    },
  };
}
