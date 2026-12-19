'use strict';

const BASE = process.env.ORDERS_URL ?? 'http://localhost:3000';

async function call(method, path, body) {
  const started = Date.now();
  const res = await fetch(BASE + path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null, ms: Date.now() - started };
}

module.exports = {
  placeOrder: (order) => call('POST', '/orders', order),
  searchCatalog: (q) => call('GET', `/catalog/search?q=${encodeURIComponent(q)}`),
};
