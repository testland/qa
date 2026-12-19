# PT-14: prove unauthenticated sockets are refused

## Problem Description

The pen test report has one open finding against the chat gateway, PT-14:
"Demonstrate, with an automated test, that a WebSocket client presenting no
session token, or a revoked one, is refused before it can subscribe to any
room." The check lives in `onConnect` in `src/server.js` and as far as we know
it works; we just never wrote the test.

`tests/messages.test.js` has the happy-path test and the helpers it uses.
CI runs `npm test`, which has a 10 second per-test timeout because a hung
socket used to block the pipeline for an hour.

## Output Specification

Add `tests/auth.test.js` with the tests that close PT-14. It must run under
`npm test` alongside the existing file. Do not change `src/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "chat-gateway",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test --test-timeout=10000 tests/" },
  "dependencies": {
    "@graphql-tools/schema": "^10.0.6",
    "graphql": "^16.9.0",
    "graphql-ws": "^6.0.4",
    "ws": "^8.18.0"
  }
}

=============== FILE: src/auth.js ===============
// Session tokens are opaque ids issued by the login service.
const SESSIONS = new Map([
  ['tok_dana', { userId: 'u_dana', revoked: false }],
  ['tok_lee_old', { userId: 'u_lee', revoked: true }],
]);

export async function verifyToken(token) {
  const session = token ? SESSIONS.get(token) : undefined;
  if (!session || session.revoked) return null;
  return { id: session.userId };
}

=============== FILE: src/pubsub.js ===============
import { EventEmitter, on } from 'node:events';

export function createPubSub() {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(0);
  return {
    publish: (topic, payload) => emitter.emit(topic, payload),
    subscriberCount: (topic) => emitter.listenerCount(topic),
    subscribe(topic) {
      // Listens from the moment subscribe() is called; return() removes the listener.
      const events = on(emitter, topic);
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

=============== FILE: src/schema.js ===============
import { makeExecutableSchema } from '@graphql-tools/schema';

export const schema = makeExecutableSchema({
  typeDefs: /* GraphQL */ `
    type Message { id: ID!  roomId: ID!  text: String!  authorId: ID! }
    type Query { health: String! }
    type Subscription { messageAdded(roomId: ID!): Message! }
  `,
  resolvers: {
    Query: { health: () => 'ok' },
    Subscription: {
      messageAdded: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`room:${roomId}`),
        resolve: (payload) => payload,
      },
    },
  },
});

=============== FILE: src/server.js ===============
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

=============== FILE: tests/helpers.js ===============
export async function waitFor(check, { timeoutMs = 2000, everyMs = 10 } = {}) {
  const until = Date.now() + timeoutMs;
  while (!check()) {
    if (Date.now() > until) throw new Error('waitFor timed out');
    await new Promise((resolve) => setTimeout(resolve, everyMs));
  }
}

=============== FILE: tests/messages.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createClient } from 'graphql-ws';
import { startServer } from '../src/server.js';
import { waitFor } from './helpers.js';

test('a signed-in client receives messages for its room', async (t) => {
  const server = await startServer();
  const client = createClient({
    url: server.url,
    webSocketImpl: WebSocket,
    connectionParams: { token: 'tok_dana' },
  });
  t.after(async () => {
    await client.dispose();
    await server.close();
  });

  const sub = client.iterate({ query: 'subscription { messageAdded(roomId: "r1") { text } }' });
  const first = sub.next();
  await waitFor(() => server.pubsub.subscriberCount('room:r1') === 1);
  server.pubsub.publish('room:r1', { id: 'm1', roomId: 'r1', text: 'hi', authorId: 'u_dana' });

  const { value } = await first;
  assert.equal(value.errors, undefined);
  assert.deepEqual(value.data, { messageAdded: { text: 'hi' } });
});
