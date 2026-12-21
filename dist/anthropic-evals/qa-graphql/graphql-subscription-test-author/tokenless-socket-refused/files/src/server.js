import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/use/ws';
import { schema } from './schema.js';
import { createPubSub } from './pubsub.js';
import { verifyToken } from './auth.js';

export async function startServer({ port = 0 } = {}) {
  const pubsub = createPubSub();
  const httpServer = createServer();
  const wss = new WebSocketServer({ server: httpServer, path: '/graphql' });

  const gql = useServer(
    {
      schema,
      context: (ctx) => ({ user: ctx.extra.user, pubsub }),
      onConnect: async (ctx) => {
        const user = await verifyToken(ctx.connectionParams?.token);
        if (!user) return false;
        ctx.extra.user = user;
      },
    },
    wss,
  );

  await new Promise((resolve) => httpServer.listen(port, resolve));
  const { port: bound } = httpServer.address();

  return {
    url: `ws://127.0.0.1:${bound}/graphql`,
    pubsub,
    async close() {
      await gql.dispose();
      await new Promise((resolve) => httpServer.close(resolve));
    },
  };
}
