# Add tests for /api/me and /api/me/orders before the mobile release

## Problem Description

Our shop API runs as a Cloudflare Worker (`src/index.js`). The mobile app
starts calling `/api/me` (profile and loyalty points) and `/api/me/orders`
next week. Both identify the user from the `sid` session cookie, looked up in
the `SESSIONS` KV namespace. `/api/products` has tests; the account endpoints
have none.

## Output Specification

- Add `test/account.test.js` covering `/api/me` and `/api/me/orders`: signed in,
  no cookie, and a cookie for an unknown session.
- If the tests expose a bug, fix it in `src/` and say what it was.
- `npm test` must pass, and `test/products.test.js` must stay as it is.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-api",
  "version": "1.12.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "dev": "wrangler dev"
  }
}

=============== FILE: wrangler.toml ===============
name = "shop-api"
main = "src/index.js"
compatibility_date = "2026-11-01"
routes = [{ pattern = "api.shop.example/*", zone_name = "shop.example" }]

[[kv_namespaces]]
binding = "CATALOG"
id = "7c1f3e0a9b2d4c6e8f1a3b5c7d9e0f12"

[[kv_namespaces]]
binding = "SESSIONS"
id = "0a2b4c6d8e1f3a5b7c9d1e3f5a7b9c11"

[[kv_namespaces]]
binding = "ORDERS"
id = "5e7a9c1b3d5f7a9c1e3b5d7f9a1c3e55"

=============== FILE: src/index.js ===============
import { authenticate } from './auth.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);

    if (url.pathname === '/api/products') {
      return json((await env.CATALOG.get('products', 'json')) ?? []);
    }

    if (url.pathname === '/api/me' || url.pathname === '/api/me/orders') {
      const user = await authenticate(request, env);
      if (!user) return json({ error: 'unauthorized' }, 401);
      if (url.pathname === '/api/me') {
        return json({ id: user.id, name: user.name, loyaltyPoints: user.points });
      }
      return json((await env.ORDERS.get(`orders:${user.id}`, 'json')) ?? []);
    }

    return json({ error: 'not_found' }, 404);
  },
};

=============== FILE: src/auth.js ===============
export async function authenticate(request, env) {
  const cookie = request.headers.get('cookie') ?? '';
  const token = /(?:^|;\s*)sid=([^;]+)/.exec(cookie)?.[1];
  if (!token) return null;
  return env.SESSIONS.get(`session:${token}`, 'json');
}

=============== FILE: test/helpers.js ===============
export function fakeKV(entries = {}) {
  const store = new Map(Object.entries(entries));
  return {
    async get(key, type) {
      if (!store.has(key)) return null;
      const raw = store.get(key);
      return type === 'json' ? JSON.parse(raw) : raw;
    },
    async put(key, value) {
      store.set(key, value);
    },
  };
}

export function request(path, init = {}) {
  return new Request(`https://api.shop.example${path}`, init);
}

=============== FILE: test/products.test.js ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { fakeKV, request } from './helpers.js';

const products = [{ sku: 'KB-104', name: 'Keyboard', price: 89 }];

function env() {
  return { CATALOG: fakeKV({ products: JSON.stringify(products) }), SESSIONS: fakeKV(), ORDERS: fakeKV() };
}

test('lists products', async () => {
  const res = await worker.fetch(request('/api/products'), env());
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), products);
});

test('unknown path is 404', async () => {
  const res = await worker.fetch(request('/api/nope'), env());
  assert.equal(res.status, 404);
});
