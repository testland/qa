'use strict';

const BASE = process.env.TOXIPROXY_URL ?? 'http://localhost:8474';

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status}`);
}

module.exports = {
  addToxic: (proxy, toxic) => req('POST', `/proxies/${proxy}/toxics`, toxic),
  removeToxic: (proxy, name) => req('DELETE', `/proxies/${proxy}/toxics/${name}`),
  setEnabled: (proxy, enabled) => req('POST', `/proxies/${proxy}`, { enabled }),
  reset: () => req('POST', '/reset'), // enables every proxy, removes every toxic
};
