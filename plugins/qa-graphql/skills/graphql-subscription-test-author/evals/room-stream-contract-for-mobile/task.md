# Pin the messageAdded stream before mobile 4.2

## Problem Description

Mobile 4.2 renders whatever arrives on `messageAdded`, using the operation in
`docs/mobile-room.graphql`. Since 4.2 also shows system notices ("Lee joined
the room") in the same stream, the mobile lead asked for a contract test on
our side before they cut the release: a short conversation - a user message,
a system join notice, another user message - must arrive in that order, with
exactly the fields mobile selects. System notices have no author; the app
draws them as a grey centred line.

The publishing side already exists (`src/chat.js`), and
`tests/messages.test.js` shows how the suite starts the gateway.

## Output Specification

Add `tests/room-contract.test.js` with the contract test. Use the operation
from `docs/mobile-room.graphql` as is. Do not change `src/`.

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

=============== FILE: docs/mobile-room.graphql ===============
subscription Room($roomId: ID!) {
  messageAdded(roomId: $roomId) {
    id
    kind
    text
    author { id name }
  }
}

=============== FILE: src/users.js ===============
const USERS = new Map([
  ['u_dana', { id: 'u_dana', name: 'Dana' }],
  ['u_lee', { id: 'u_lee', name: 'Lee' }],
]);

export const users = {
  async byId(id) {
    const user = USERS.get(id);
    if (!user) throw new Error(`unknown user ${id}`);
    return user;
  },
};

=============== FILE: src/chat.js ===============
let seq = 0;

export function postMessage(pubsub, roomId, authorId, text) {
  pubsub.publish(`room:${roomId}`, { id: `m${++seq}`, roomId, kind: 'USER', text, authorId });
}

export function announceJoin(pubsub, roomId, userName) {
  pubsub.publish(`room:${roomId}`, {
    id: `m${++seq}`, roomId, kind: 'SYSTEM', text: `${userName} joined the room`, authorId: 'system',
  });
}

=============== FILE: src/schema.js ===============
import { makeExecutableSchema } from '@graphql-tools/schema';
import { users } from './users.js';

export const schema = makeExecutableSchema({
  typeDefs: /* GraphQL */ `
    enum MessageKind { USER SYSTEM }
    type User { id: ID!  name: String! }
    type Message { id: ID!  kind: MessageKind!  text: String!  author: User }
    type Query { health: String! }
    type Subscription { messageAdded(roomId: ID!): Message! }
  `,
  resolvers: {
    Query: { health: () => 'ok' },
    Message: { author: (message) => users.byId(message.authorId) },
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

=============== FILE: tests/messages.test.js ===============
import { test } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { createClient } from 'graphql-ws';
import { startServer } from '../src/server.js';
import { postMessage } from '../src/chat.js';

test('a user message reaches a subscriber of its room', async (t) => {
  const server = await startServer();
  const client = createClient({ url: server.url, webSocketImpl: WebSocket });
  t.after(async () => { await client.dispose(); await server.close(); });

  const sub = client.iterate({ query: 'subscription { messageAdded(roomId: "r1") { text } }' });
  const first = sub.next();
  while (server.pubsub.subscriberCount('room:r1') === 0) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  postMessage(server.pubsub, 'r1', 'u_dana', 'hi');

  const { value } = await first;
  assert.deepEqual(value.data, { messageAdded: { text: 'hi' } });
});
