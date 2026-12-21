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
