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
