'use strict';

function createApnsClient(cfg, transport) {
  const host = cfg.apns.production ? 'api.push.apple.com' : 'api.sandbox.push.apple.com';
  return {
    host,
    send(token, { headers, payload }) {
      return transport.request({
        host,
        path: `/3/device/${token}`,
        headers: { 'apns-topic': cfg.apns.topic, ...headers },
        body: JSON.stringify(payload),
      });
    },
  };
}

module.exports = { createApnsClient };
