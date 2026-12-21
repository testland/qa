import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { EventEmitter } from 'node:events';
import { createStreamServer } from '../src/stream-server.js';

test('streams updates for the requested topic only', async (t) => {
  const bus = new EventEmitter();
  const server = createStreamServer(bus);
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());

  const body = await new Promise((resolve) => {
    http.get({ port: server.address().port, path: '/api/stream/orders' }, (res) => {
      let text = '';
      let sent = false;
      res.setEncoding('utf8');
      res.on('data', (c) => {
        text += c;
        if (!sent && text.startsWith(': connected')) {
          sent = true;
          bus.emit('update', 'alerts', { open: 1 });
          bus.emit('update', 'orders', { count: 3 });
        }
        if (text.includes('count')) { res.destroy(); resolve(text); }
      });
    });
  });

  assert.equal(body, ': connected\n\ndata: {"count":3}\n\n');
});
