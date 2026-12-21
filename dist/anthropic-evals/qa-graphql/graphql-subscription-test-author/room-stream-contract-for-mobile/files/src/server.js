import { createServer } from 'node:http';
import { EventEmitter, on } from 'node:events';
import { WebSocketServer } from 'ws';
import { useServer } from 'graphql-ws/use/ws';
import { schema } from './schema.js';

function createPubSub() {
  const emitter = new EventEmitter();
  return {
    publish: (topic, payload) => emitter.emit(topic, payload),
    subscriberCount: (topic) => emitter.listenerCount(topic),
    subscribe(topic) {
      const events = on(emitter, topic); // listening starts here
      return {
        async next() {
          const { done, value } = await events.next();
          return done ? { done, value: undefined } : { done, value: value[0] };
        },
        return: () => events.return(),
        [Symbol.asyncIterator]() { return this; },
      };
    },
  };
}

export async function startServer({ port = 0 } = {}) {
  const pubsub = createPubSub();
  const httpServer = createServer();
  const wss = new WebSocketServer({ server: httpServer, path: '/graphql' });
  const gql = useServer({ schema, context: () => ({ pubsub }) }, wss);
  await new Promise((resolve) => httpServer.listen(port, resolve));
  return {
    url: `ws://127.0.0.1:${httpServer.address().port}/graphql`,
    pubsub,
    async close() {
      await gql.dispose();
      await new Promise((resolve) => httpServer.close(resolve));
    },
  };
}
