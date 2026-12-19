# Resolver, filter, and error tests

## Contents

- Resolver-level pubsub test
- Event-sequence and filter tests
- Error propagation tests

Isolate the resolver's pubsub wiring from the transport stack, then assert the
filter predicate and error propagation.

## Resolver-level pubsub test

Isolate the resolver's pubsub wiring without a full transport stack using
the `graphql` `subscribe` function directly:

```typescript
import { subscribe, parse } from 'graphql';
import { schema, pubsub } from './schema';

it('resolver emits events published to the channel', async () => {
  const result = await subscribe({
    schema,
    document: parse('subscription { messageAdded { id text } }'),
  });

  if ('errors' in result) throw new Error('Subscription failed');

  // Call next() before publishing: graphql-subscriptions 3.x attaches its
  // pubsub listener on the first next(), so an earlier publish is lost.
  const first = result.next();
  pubsub.publish('MESSAGE_ADDED', { messageAdded: { id: '1', text: 'hello' } });

  const { value } = await first;
  expect(value.data).toEqual({ messageAdded: { id: '1', text: 'hello' } });

  await result.return?.(); // clean up iterator
});
```

This tests the resolver in isolation - no WebSocket server, no client
library. Pair with transport-layer tests for full coverage.

`PubSub` from graphql-subscriptions 3.x subscribes to the engine only when
`next()` is first called on its iterator (`allSubscribed` stays unset until
then, per
[src/pubsub-async-iterable-iterator.ts](https://github.com/apollographql/graphql-subscriptions/blob/master/src/pubsub-async-iterable-iterator.ts),
accessed 2026-12-19), and its `publish` emits only to listeners that exist at
that moment ([src/pubsub.ts](https://github.com/apollographql/graphql-subscriptions/blob/master/src/pubsub.ts)).
An event published before that first `next()` is dropped and the test hangs
until its timeout.

## Event-sequence and filter tests

Over a transport the server subscribes only after the WebSocket handshake and
the client's `Subscribe` message, so publishing straight after
`client.iterate()` loses the events. Wait until the server's listener exists.
`PubSub` accepts the `EventEmitter` it uses (`new PubSub({ eventEmitter })`),
so the schema module can export that emitter for tests:

```typescript
// schema.ts
//   export const events = new EventEmitter();
//   export const pubsub = new PubSub({ eventEmitter: events });
import { events, pubsub } from './schema';

async function waitForListener(trigger: string) {
  while (events.listenerCount(trigger) === 0) {
    await new Promise((r) => setTimeout(r, 10));
  }
}

it('only emits events that pass the filter predicate', async () => {
  const sub = client.iterate({
    query: 'subscription Messages($channel: String!) { messageAdded(channel: $channel) { text } }',
    variables: { channel: 'team-a' },
  });

  await waitForListener('MESSAGE_ADDED');
  pubsub.publish('MESSAGE_ADDED', { channel: 'team-b', messageAdded: { text: 'wrong' } });
  pubsub.publish('MESSAGE_ADDED', { channel: 'team-a', messageAdded: { text: 'right' } });

  const { value } = await sub.next();
  expect(value.data?.messageAdded?.text).toBe('right');
  await sub.return?.();
});
```

## Error propagation tests

Per [the-guild.dev/graphql/sse/recipes](https://the-guild.dev/graphql/sse/recipes),
resolver errors during a subscription should surface via the iterator, not
crash the server:

```typescript
it('surfaces resolver errors as GraphQL errors, not exceptions', async () => {
  const result = await subscribe({
    schema: errorSchema, // schema whose subscription resolver throws
    document: parse('subscription { failingFeed }'),
  });

  if ('errors' in result) throw new Error('Subscribe itself failed');

  const { value } = await result.next();
  expect(value.errors).toBeDefined();
  expect(value.errors?.[0].message).toMatch(/expected error/i);
});
```
