# PR checks deploy to staging and fail for forks and at random

## Problem Description

Every pull request deploys our cart Worker to the shared staging environment
and then runs `tests/e2e` against the staging URL. Three problems:

- PRs from forks fail immediately: no `CLOUDFLARE_API_TOKEN` secret.
- Two PRs open at the same time overwrite each other's staging deploy, so one
  of them tests the other's code.
- The cart tests fail every few runs; carts left by earlier runs and other
  people's manual testing are still in staging, and a catalog edit someone
  made in the staging KV namespace last week broke the price assertion.

## Output Specification

- PR checks must run with no Cloudflare credentials and no deployed Worker,
  and must still exercise the KV catalog lookup and the Durable Object cart
  (add, remove, and that the cart keeps its contents between requests).
- Keep one check against staging, but only after a merge to `main` deploys it.
- Change `.github/workflows/ci.yml`, `package.json`, and add whatever test
  config and test files are needed. Leave `src/` as it is unless a test shows a
  bug.
- Dependencies install in CI with `npm ci`; nothing can be installed or run
  here, so write the config precisely and say which package versions you
  assumed.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "cart-worker",
  "version": "0.9.0",
  "private": true,
  "type": "module",
  "scripts": {
    "deploy:staging": "wrangler deploy --env staging",
    "test:e2e": "node --test tests/e2e"
  },
  "devDependencies": {
    "wrangler": "^4.40.0"
  }
}

=============== FILE: wrangler.jsonc ===============
{
  "name": "cart-worker",
  "main": "src/index.js",
  "compatibility_date": "2026-11-01",
  "kv_namespaces": [{ "binding": "CATALOG", "id": "4d1c7a2e9b3f4e6a8c0d2f4a6b8c0e13" }],
  "durable_objects": { "bindings": [{ "name": "CART", "class_name": "Cart" }] },
  "migrations": [{ "tag": "v1", "new_sqlite_classes": ["Cart"] }],
  "env": {
    "staging": {
      "kv_namespaces": [{ "binding": "CATALOG", "id": "9f8e7d6c5b4a39281706f5e4d3c2b1a0" }],
      "durable_objects": { "bindings": [{ "name": "CART", "class_name": "Cart" }] }
    }
  }
}

=============== FILE: src/index.js ===============
export { Cart } from './cart.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sku = url.pathname.match(/^\/catalog\/([\w-]+)$/)?.[1];
    if (sku && request.method === 'GET') {
      const item = await env.CATALOG.get(`sku:${sku}`, 'json');
      return item ? Response.json(item) : new Response('not found', { status: 404 });
    }

    const cartId = url.pathname.match(/^\/cart\/([\w-]+)$/)?.[1];
    if (!cartId) return new Response('not found', { status: 404 });
    const cart = env.CART.get(env.CART.idFromName(cartId));

    if (request.method === 'GET') return Response.json(await cart.list());
    const { sku: itemSku, qty } = await request.json();
    if (request.method === 'POST') return Response.json(await cart.add(itemSku, qty));
    if (request.method === 'DELETE') return Response.json(await cart.remove(itemSku));
    return new Response('method not allowed', { status: 405 });
  },
};

=============== FILE: src/cart.js ===============
import { DurableObject } from 'cloudflare:workers';

export class Cart extends DurableObject {
  async list() {
    return (await this.ctx.storage.get('items')) ?? {};
  }

  async add(sku, qty = 1) {
    const items = await this.list();
    items[sku] = (items[sku] ?? 0) + qty;
    await this.ctx.storage.put('items', items);
    return items;
  }

  async remove(sku) {
    const items = await this.list();
    delete items[sku];
    await this.ctx.storage.put('items', items);
    return items;
  }
}

=============== FILE: tests/e2e/cart.e2e.test.js ===============
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.WORKER_URL;

test('catalog lookup returns price', async () => {
  const res = await fetch(`${BASE}/catalog/KB-104`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).price, 89);
});

test('cart add then remove', async () => {
  await fetch(`${BASE}/cart/qa-cart`, { method: 'POST', body: JSON.stringify({ sku: 'KB-104', qty: 2 }) });
  let items = await (await fetch(`${BASE}/cart/qa-cart`)).json();
  assert.deepEqual(items, { 'KB-104': 2 });
  await fetch(`${BASE}/cart/qa-cart`, { method: 'DELETE', body: JSON.stringify({ sku: 'KB-104' }) });
  items = await (await fetch(`${BASE}/cart/qa-cart`)).json();
  assert.deepEqual(items, {});
});

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [pull_request]
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: '22' }
      - run: npm ci
      - run: npm run deploy:staging
        env:
          CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      - run: npm run test:e2e
        env:
          WORKER_URL: https://cart-worker-staging.shop.workers.dev
