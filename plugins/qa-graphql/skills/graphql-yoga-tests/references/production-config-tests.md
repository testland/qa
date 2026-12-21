# Production-config tests

Mirror the production plugin set in test so prod-only gates are exercised. Run these
under `NODE_ENV=production` in CI.

## Introspection disabled

Per the introspection catalog in `graphql-complexity-limit-tester` (references/introspection.md):

```typescript
import { useDisableIntrospection } from '@graphql-yoga/plugin-disable-introspection';

test('introspection disabled', async () => {
  const yoga = createYoga({
    schema,
    plugins: [useDisableIntrospection()],
  });
  const resp = await yoga.fetch('http://yoga/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '{ __schema { types { name } } }' }),
  });
  const result = await resp.json();
  expect(result.errors).toBeDefined();
  expect(result.errors[0].message).toMatch(/introspection/i);
});
```

## Persisted-operations test

Per the persisted-query catalog in `graphql-complexity-limit-tester` (references/persisted-queries.md), Mode 2:

```typescript
import { usePersistedOperations } from '@graphql-yoga/plugin-persisted-operations';

const operations = {
  'abcdef': '{ greetings }',
};

test('rejects unregistered hash in strict mode', async () => {
  const yoga = createYoga({
    schema,
    plugins: [
      usePersistedOperations({
        getPersistedOperation: (key) => operations[key],
      }),
    ],
  });
  const resp = await yoga.fetch('http://yoga/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      extensions: {
        persistedQuery: { version: 1, sha256Hash: 'unknown' },
      },
    }),
  });
  // The default not-found error is a GraphQLError with no `http`
  // extension, so Yoga answers 200 with the error in the body.
  expect(resp.status).toBe(200);
  const result = await resp.json();
  expect(result.errors[0].message).toBe('PersistedQueryNotFound');
  expect(result.errors[0].extensions.code).toBe('PERSISTED_QUERY_NOT_IN_LIST');
});
```

The plugin is strict by default (`allowArbitraryOperations` defaults to
`false`, so a raw `query` fails with `PersistedQueryOnly`), and its
default errors carry no HTTP status, per the
[plugin source](https://github.com/graphql-hive/graphql-yoga/blob/main/packages/plugins/persisted-operations/src/index.ts)
and Yoga's status selection in
[error.ts](https://github.com/graphql-hive/graphql-yoga/blob/main/packages/graphql-yoga/src/error.ts)
(`@graphql-yoga/plugin-persisted-operations` 4.2.0, graphql-yoga 6.2.0,
accessed 2026-12-19). To send a 404, pass `customErrors.notFound` as
`{ message: 'PersistedQueryNotFound', extensions: { http: { status: 404 } } }`.
