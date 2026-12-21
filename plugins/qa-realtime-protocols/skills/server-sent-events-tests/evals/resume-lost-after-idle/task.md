# Build status badge misses transitions after a network blip, but only on quiet builds

## Problem Description

The build page follows `GET /builds/<id>/stream` (`src/build-stream.js`). When
a phone or laptop drops the connection, the browser reconnects on its own and
our server replays whatever the client missed, starting after the
`Last-Event-ID` the browser sends. `test/replay.test.js` covers that and is
green.

Users still report badges stuck on "running" after a blip when the build had
actually failed. It only happens when the build sat in a long step before the
blip (stream quiet for a minute or more); during busy phases replay works. The
proxy logs show that the reconnect requests in those cases arrive without a
`Last-Event-ID` header.

## Output Specification

- Find the cause and fix it in `src/`.
- Add `test/resume-after-idle.test.js` that fails on the current code and
  passes on the fix. Keep `test/replay.test.js` passing.
- Keep `createBuildStream(log, options)` and the event format the build page
  consumes (`event: status`, JSON data, numeric ids) unchanged.
- `npm test` must pass, and the suite must not take minutes.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "build-stream",
  "version": "1.8.2",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/sse.js ===============
'use strict';

// Serialises one event in the text/event-stream format.
function formatEvent({ id, event, data }) {
  return `id: ${id ?? ''}\nevent: ${event}\ndata: ${data}\n\n`;
}

module.exports = { formatEvent };

=============== FILE: src/event-log.js ===============
'use strict';
const { EventEmitter } = require('node:events');

class EventLog extends EventEmitter {
  constructor() {
    super();
    this.events = [];
  }
  append(type, payload) {
    const evt = { id: this.events.length + 1, type, payload };
    this.events.push(evt);
    this.emit('event', evt);
    return evt;
  }
  since(id) {
    return this.events.filter((e) => e.id > id);
  }
}

module.exports = { EventLog };

=============== FILE: src/build-stream.js ===============
'use strict';
const http = require('node:http');
const { formatEvent } = require('./sse');

function createBuildStream(log, { heartbeatMs = 15000 } = {}) {
  return http.createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });

    const send = (e) => res.write(formatEvent({ id: e.id, event: e.type, data: JSON.stringify(e.payload) }));
    // First connection: the page was rendered with the current state, so start live.
    // Reconnection: the browser tells us the last id it saw; replay what came after.
    const lastId = req.headers['last-event-id'];
    if (lastId !== undefined) log.since(Number(lastId)).forEach(send);
    log.on('event', send);

    // Keep proxies from closing quiet connections.
    const heartbeat = setInterval(() => res.write(formatEvent({ event: 'ping', data: '' })), heartbeatMs);

    req.on('close', () => {
      clearInterval(heartbeat);
      log.off('event', send);
    });
  });
}

module.exports = { createBuildStream };

=============== FILE: test/replay.test.js ===============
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
