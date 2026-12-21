'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createBuildStream } = require('../src/build-stream');
const { EventLog } = require('../src/event-log');

function read(port, headers, count) {
  return new Promise((resolve) => {
    http.get({ port, path: '/builds/b1/stream', headers }, (res) => {
      let text = '';
      res.setEncoding('utf8');
      res.on('data', (c) => {
        text += c;
        const blocks = text.split('\n\n').filter(Boolean);
        if (blocks.length >= count) {
          res.destroy();
          resolve(blocks.slice(0, count));
        }
      });
    });
  });
}

test('replays events after Last-Event-ID', async (t) => {
  const log = new EventLog();
  log.append('status', { state: 'queued' });
  log.append('status', { state: 'running' });
  log.append('status', { state: 'failed' });
  const server = createBuildStream(log);
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());

  const blocks = await read(server.address().port, { 'last-event-id': '2' }, 1);
  assert.match(blocks[0], /^id: 3\nevent: status\ndata: {"state":"failed"}$/);
});
