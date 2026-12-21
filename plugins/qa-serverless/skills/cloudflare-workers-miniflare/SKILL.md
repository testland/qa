---
name: cloudflare-workers-miniflare
description: "Use when Cloudflare Workers code needs tests locally: Miniflare 3 (workerd-backed), wrangler dev, emulated KV, Durable Objects, R2 and D1 bindings, and in-process tests with Vitest and @cloudflare/vitest-plugin (formerly @cloudflare/vitest-pool-workers)."
---

# cloudflare-workers-miniflare

## Overview

Miniflare 3 is the official Workers simulator. Per
[developers.cloudflare.com/workers](https://developers.cloudflare.com/workers/testing/miniflare/),
Miniflare 3 is built on top of `workerd` - the same runtime that
serves production Workers traffic. This means local-mode
behaviour matches prod with very high fidelity.

Three integration patterns:

1. **`wrangler dev`** (CLI; live-reload during dev).
2. **Programmatic Miniflare** (`getMiniflare()`; for integration
   tests).
3. **`@cloudflare/vitest-plugin`** (Vitest + in-process
   Workers; the recommended unit-test path). It was named
   `@cloudflare/vitest-pool-workers` before 1.0.0.

## When to use

- Unit / integration tests for Cloudflare Workers code.
- Tests for KV / Durable Objects / R2 / D1 bindings.
- Local-development of Workers without deploying.

## Authoring

### Install

```bash
npm install --save-dev wrangler miniflare @cloudflare/vitest-plugin vitest
```

### wrangler dev (CLI)

```bash
wrangler dev --local        # workerd locally; no remote calls
wrangler dev                # default = local-mode in Wrangler 3+
```

Now `curl http://localhost:8787` hits the local Worker.

### Programmatic Miniflare

Per [miniflare.dev](https://miniflare.dev/):

```typescript
import { Miniflare } from 'miniflare';

const mf = new Miniflare({
  scriptPath: './src/worker.js',
  modules: true,
  kvNamespaces: ['MY_KV'],
  d1Databases: ['DB'],
  r2Buckets: ['MY_BUCKET'],
  durableObjects: {
    COUNTER: 'Counter',
  },
});

const res = await mf.dispatchFetch('https://example.com/');
expect(res.status).toBe(200);
expect(await res.text()).toBe('Hello');

await mf.dispose();
```

### @cloudflare/vitest-plugin (recommended for unit tests)

Per [Vitest integration: write your first test](https://developers.cloudflare.com/workers/testing/vitest-integration/write-your-first-test/)
(accessed 2026-12-19), the `cloudflareTest()` Vite plugin configures
the integration, and tests import `env` and `exports` from
`cloudflare:workers`:

```typescript
// vitest.config.ts
import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.toml' },
    }),
  ],
});

// src/worker.test.ts
import { env, exports } from 'cloudflare:workers';
import { expect, test } from 'vitest';

test('responds with hello', async () => {
  const response = await exports.default.fetch('https://example.com/');
  expect(await response.text()).toBe('Hello');
});

test('writes to KV', async () => {
  await env.MY_KV.put('key', 'value');
  expect(await env.MY_KV.get('key')).toBe('value');
});
```

This is the **lowest-overhead** test path - runs inside workerd.

Older projects: `@cloudflare/vitest-pool-workers` before 0.13.0
used `defineWorkersConfig` from `@cloudflare/vitest-pool-workers/config`
with `test.poolOptions.workers`, and tests imported `env` and `SELF`
from `cloudflare:test`. 0.13.0 replaced that config with the
`cloudflareTest()` plugin, moved `env` to `cloudflare:workers` and
replaced `SELF.fetch()` with `exports.default.fetch()` (which does
not serve static Assets); 1.0.0 renamed the package to
`@cloudflare/vitest-plugin`. Per the
[package changelog](https://github.com/cloudflare/workers-sdk/blob/main/packages/vitest-plugin/CHANGELOG.md)
and the [migration guide](https://developers.cloudflare.com/workers/testing/vitest-integration/migration-guides/migrate-to-vitest-plugin/)
(both accessed 2026-12-19).

### Durable Objects testing

```typescript
import { env } from 'cloudflare:workers';

test('counter increments', async () => {
  const id = env.COUNTER.idFromName('test');
  const stub = env.COUNTER.get(id);
  const r1 = await stub.fetch('https://example.com/increment');
  expect(await r1.text()).toBe('1');
  const r2 = await stub.fetch('https://example.com/increment');
  expect(await r2.text()).toBe('2');
});
```

Per Cloudflare docs, the Vitest integration's `env` exposes the
Durable Object namespace exactly as in production.

### D1 testing

```typescript
import { env } from 'cloudflare:workers';

test('d1 query', async () => {
  await env.DB.exec('CREATE TABLE IF NOT EXISTS users (id INT, name TEXT)');
  await env.DB.prepare('INSERT INTO users VALUES (?, ?)').bind(1, 'alice').run();
  const { results } = await env.DB.prepare('SELECT * FROM users').all();
  expect(results).toEqual([{ id: 1, name: 'alice' }]);
});
```

## Running

```bash
npx vitest run                # @cloudflare/vitest-plugin
wrangler dev                  # CLI dev
```

## CI integration

```yaml
jobs:
  workers-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npx vitest run
```

No CF account/API key needed - `@cloudflare/vitest-plugin` runs
locally via workerd.

## Anti-patterns

| Anti-pattern | Why it fails | Fix |
|---|---|---|
| Test against deployed Worker | Slow; flaky; rate-limited | Use the Vitest integration (`@cloudflare/vitest-plugin`) |
| Mock the fetch API | Loses Workers' standard-Web-Platform shape | Use real Worker isolation |
| Skip Durable Object tests | Fan-out + consistency bugs hide | Test DO classes directly |
| KV `getWithMetadata` not tested for stale-read behavior | KV is eventually consistent | Test the consistency requirements |
| Local-mode time differs from prod | Cron / scheduled triggers won't fire on their own under `wrangler dev` | Call the `scheduled()` handler directly (see Limitations) |
| Hardcoded API key in worker | Exposed in source map / fetch | Use Workers Secrets (wrangler secret) |
| No assertion on response headers | Cache-Control / CORS bugs | Inspect response.headers |
| Cold-start tests against local Worker | Local cold start ~0ms; not representative | Per `serverless-integration-test-builder` (its cold-start budget reference), test cold-start budget on deployed Worker |

## Limitations

- **Workerd local-mode mirrors prod with ~95% fidelity.** Edge-
  cases around network egress, KV durability, R2 ranges may
  differ. Test against staging for high-fidelity.
- **No production analytics in local-mode.** Workers Analytics
  Engine writes are no-ops locally.
- **Bindings to remote services** (e.g., remote KV from a
  different account) need explicit `remote: true` config in
  Wrangler 3.
- **Cron Triggers don't fire on their own under `wrangler dev`.**
  Invoke the handler instead: request `/cdn-cgi/local/scheduled`
  (optional `cron` and `time` query parameters) on the dev server,
  call `(await mf.getWorker()).scheduled({ cron })` with the
  Miniflare API (a `crons` option also makes Miniflare dispatch on
  schedule), or pass `createScheduledController()` from
  `cloudflare:test` to `worker.scheduled()` in Vitest. Per
  [Cron Triggers: test locally](https://developers.cloudflare.com/workers/configuration/cron-triggers/#test-cron-triggers-locally),
  [Miniflare scheduled events](https://developers.cloudflare.com/workers/testing/miniflare/core/scheduled/)
  and [Vitest test APIs](https://developers.cloudflare.com/workers/testing/vitest-integration/test-apis/)
  (all accessed 2026-12-19).
- **WebSocket Hibernation** (Durable Objects) has subtleties in
  local mode; verify against deployed.

## References

- Miniflare 3 docs:
  [developers.cloudflare.com/workers/testing/miniflare/](https://developers.cloudflare.com/workers/testing/miniflare/).
- Wrangler dev:
  [developers.cloudflare.com/workers/wrangler/commands/#dev](https://developers.cloudflare.com/workers/wrangler/commands/#dev).
- Vitest integration (`@cloudflare/vitest-plugin`):
  [developers.cloudflare.com/workers/testing/vitest-integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)
  and its [migration guide](https://developers.cloudflare.com/workers/testing/vitest-integration/migration-guides/migrate-to-vitest-plugin/)
  (accessed 2026-12-19).
- `@cloudflare/vitest-plugin` changelog (0.13.0 config change, 1.0.0 rename):
  [github.com/cloudflare/workers-sdk](https://github.com/cloudflare/workers-sdk/blob/main/packages/vitest-plugin/CHANGELOG.md)
  (accessed 2026-12-19).
- Cloudflare Workers runtime overview:
  [developers.cloudflare.com/workers](https://developers.cloudflare.com/workers/).
- Companion catalog:
  `serverless-integration-test-builder` (its cold-start budget reference).
- Other serverless tools:
  `aws-sam-local-testing`,
  `azure-functions-tests`.
