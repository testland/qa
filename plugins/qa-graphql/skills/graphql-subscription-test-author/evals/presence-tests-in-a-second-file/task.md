# Tests for the new presenceChanged subscription

## Problem Description

`presenceChanged(roomId)` went out in last week's release without tests. The
web client shows the "who's here" list from it, and the mobile team starts on
it next sprint, so I want it pinned before they do.

What it has to do:

- a subscriber to a room receives that room's join and leave events, in the
  order they were published;
- events for other rooms never reach it;
- when the client unsubscribes, the server stops listening for that
  subscriber (we leaked listeners in the messages feature last spring).

`tests/messages.test.js` is the only subscription test we have; follow it
where it makes sense. CI runs the whole `tests/` folder with `npm test`.

## Output Specification

Add `tests/presence.test.js`. `npm test` must pass with both test files in
the folder. Do not change `src/`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "chat-gateway",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "@graphql-tools/schema": "^10.0.6",
    "graphql": "^16.9.0",
    "graphql-ws": "^6.0.4",
    "ws": "^8.18.0"
  }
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
    enum PresenceStatus { JOINED LEFT }
    type Presence { roomId: ID!  userId: ID!  status: PresenceStatus! }
    type Message { id: ID!  roomId: ID!  text: String! }
    type Query { health: String! }
    type Subscription {
      messageAdded(roomId: ID!): Message!
      presenceChanged(roomId: ID!): Presence!
    }
  `,
  resolvers: {
    Query: { health: () => 'ok' },
    Subscription: {
      messageAdded: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`room:${roomId}`),
        resolve: (payload) => payload,
      },
      presenceChanged: {
        subscribe: (_p, { roomId }, ctx) => ctx.pubsub.subscribe(`presence:${roomId}`),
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

=============== FILE: tests/messages.test.js ===============
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createClient } from 'graphql-ws';
import { startServer } from '../src/server.js';

const PORT = 4010;
const URL = `ws://127.0.0.1:${PORT}/graphql`;
let server;

before(async () => { server = await startServer({ port: PORT }); });
after(async () => { await server.close(); });

const until = async (check) => {
  while (!check()) await new Promise((resolve) => setTimeout(resolve, 10));
};

test('a client receives messages for its room', async () => {
  const client = createClient({ url: URL, webSocketImpl: WebSocket });
  const sub = client.iterate({ query: 'subscription { messageAdded(roomId: "r1") { text } }' });
  const first = sub.next();
  await until(() => server.pubsub.subscriberCount('room:r1') === 1);
  server.pubsub.publish('room:r1', { id: 'm1', roomId: 'r1', text: 'hi' });

  const { value } = await first;
  assert.equal(value.errors, undefined);
  assert.deepEqual(value.data, { messageAdded: { text: 'hi' } });
  await client.dispose();
});
