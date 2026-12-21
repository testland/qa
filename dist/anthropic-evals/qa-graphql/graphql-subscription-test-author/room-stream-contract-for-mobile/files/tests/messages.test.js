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
