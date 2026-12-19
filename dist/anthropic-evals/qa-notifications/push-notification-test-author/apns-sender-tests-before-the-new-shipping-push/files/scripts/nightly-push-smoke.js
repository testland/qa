'use strict';

// Fails the nightly job if APNs rejects our credentials.
const { loadConfig } = require('../src/config');
const { createApnsClient } = require('../src/apns/client');
const { http2Transport } = require('../src/apns/http2-transport');
const { recentIosTokens } = require('../src/db');

(async () => {
  const cfg = loadConfig();
  const client = createApnsClient(cfg, http2Transport(cfg));
  const tokens = await recentIosTokens(cfg.db.url, 25); // most recently active devices
  for (const token of tokens) {
    const res = await client.send(token, {
      headers: { 'apns-push-type': 'alert', 'apns-priority': '10' },
      payload: { aps: { alert: { title: '[smoke] Order shipped', body: 'Nightly APNs check' } } },
    });
    if (res.status === 403) process.exit(1);
  }
})();
