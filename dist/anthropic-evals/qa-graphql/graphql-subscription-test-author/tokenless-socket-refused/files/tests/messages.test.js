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
