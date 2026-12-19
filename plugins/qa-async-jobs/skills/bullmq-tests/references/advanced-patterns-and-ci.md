# BullMQ advanced patterns and CI wiring

Deep reference for the `bullmq-tests` SKILL.md. Consult when a test
asserts retry / backoff, job-scheduler (repeat-job) registration, or
FlowProducer parent-child semantics, or when wiring BullMQ tests into
CI.

Contents:

- Retry + backoff
- Repeat-job (cron / interval): Job Schedulers
- FlowProducer for parent-child jobs
- CI integration

[bm-gh]: https://github.com/taskforcesh/bullmq

## Retry + backoff

Configure attempts and backoff when enqueuing:

```typescript
await queue.add('flaky', { id: 1 }, {
  attempts: 3,
  backoff: { type: 'exponential', delay: 1000 },
});
```

To test that a worker actually retries:

```typescript
let attempts = 0;
const flakyProcessor = async (job: Job) => {
  attempts++;
  if (attempts < 3) throw new Error('transient');
  return 'success';
};

const worker = new Worker('flaky', flakyProcessor, { connection: redisConfig });
// ... await events.completed → assert attempts === 3
```

## Repeat-job (cron / interval): Job Schedulers

Per the [Job Schedulers guide][bm-js] (accessed 2026-12-19), "Job
Schedulers replace 'repeatable jobs', and are available in v5.16.0
and onwards". BullMQ 6.0.0 removed the legacy API: "the repeat option
on Queue#add and Queue#addBulk, the Repeat class,
Queue#getRepeatableJobs(), Queue#removeRepeatable(), and
Queue#removeRepeatableByKey()" ([changelog][bm-changelog], accessed
2026-12-19). Register the schedule with `upsertJobScheduler`:

```typescript
await queue.upsertJobScheduler(
  'hourly-cleanup',                 // scheduler id
  { pattern: '0 * * * *' },         // cron syntax
  { name: 'hourly-cleanup', data: {} },
);
```

For tests, assert the scheduler is registered; the scheduler id comes
back as `key` ([managing job schedulers][bm-js-manage], accessed
2026-12-19):

```typescript
const schedulers = await queue.getJobSchedulers();
expect(schedulers).toHaveLength(1);
expect(schedulers[0].key).toBe('hourly-cleanup');
expect(schedulers[0].pattern).toBe('0 * * * *');
```

[bm-js]: https://docs.bullmq.io/guide/job-schedulers
[bm-js-manage]: https://docs.bullmq.io/guide/job-schedulers/manage-job-schedulers
[bm-changelog]: https://github.com/taskforcesh/bullmq/blob/master/docs/gitbook/changelog.md

Cross-ref `cron-job-test-author`
for cron-expression validation patterns.

## FlowProducer for parent-child jobs

Per [bm-gh][bm-gh] the README references parent-child relationships
via FlowProducer:

```typescript
import { FlowProducer } from 'bullmq';

const flow = new FlowProducer({ connection: redisConfig });
const tree = await flow.add({
  name: 'parent-job',
  queueName: 'parents',
  data: {},
  children: [
    { name: 'child-1', queueName: 'children', data: { idx: 1 } },
    { name: 'child-2', queueName: 'children', data: { idx: 2 } },
  ],
});

// Test: parent only completes after all children complete
```

## CI integration

For tests that need real Redis:

```yaml
services:
  redis:
    image: redis:7
    ports: [6379:6379]
```

Unit tests that call the processor function directly (SKILL.md
Worked example) need no service. `ioredis-mock` is not a way to skip
Redis for anything that builds a `Queue` or `Worker`: BullMQ's Lua
scripts call `cmsgpack`, which the mock does not provide (SKILL.md
Limitations).
