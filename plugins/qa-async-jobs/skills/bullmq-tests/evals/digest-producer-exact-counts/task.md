# Proper tests for the daily digest producer before it runs twice a day

## Problem Description

`enqueueDailyDigests` is called by the 06:00 cron with every active user and puts
one `daily-digest` job per eligible user on the `email-digest` queue. Next sprint
we move it to twice a day, and the only test we have is weak: it uses `toContain`,
and someone added a 250 ms sleep to it at some point "to make it pass".

Before we touch the schedule I want producer tests that pin down:

- only users with `digestOptIn` who have not bounced (`bouncedAt` empty) get a job;
- running it again for the same date adds nothing (the job id is per user and date);
- running it for the next date adds a new job per user;
- the job name and payload.

Assert exact job counts. The tests run against a real Redis on localhost:6379 (the
CI service container locally and in CI; nobody flushes the local one).

## Output Specification

Rewrite `test/digest.test.js` with these tests. If the tests show a problem in
`src/digest.js`, fix it there.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "notifications",
  "version": "2.7.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run"
  },
  "dependencies": {
    "bullmq": "^5.56.0"
  },
  "devDependencies": {
    "vitest": "^3.2.4"
  }
}

=============== FILE: src/connection.js ===============
export const connection = {
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
  maxRetriesPerRequest: null,
};

=============== FILE: src/queues.js ===============
import { Queue } from 'bullmq';
import { connection } from './connection.js';

export const digestQueue = new Queue('email-digest', { connection });

=============== FILE: src/digest.js ===============
import { digestQueue } from './queues.js';

// Called by the cron with every active user. One digest per user per date.
export async function enqueueDailyDigests(users, date) {
  users
    .filter((user) => user.digestOptIn && !user.bouncedAt)
    .forEach(async (user) => {
      await digestQueue.add(
        'daily-digest',
        { userId: user.id, date },
        { jobId: `digest:${user.id}:${date}`, removeOnComplete: true },
      );
    });
}

=============== FILE: src/cron.js ===============
import { enqueueDailyDigests } from './digest.js';
import { activeUsers } from './users.js';

export async function runDigestCron(now = new Date()) {
  const date = now.toISOString().slice(0, 10);
  await enqueueDailyDigests(await activeUsers(), date);
}

=============== FILE: test/digest.test.js ===============
import { describe, it, expect, afterAll } from 'vitest';
import { digestQueue } from '../src/queues.js';
import { enqueueDailyDigests } from '../src/digest.js';

describe('enqueueDailyDigests', () => {
  afterAll(async () => {
    await digestQueue.close();
  });

  it('enqueues a digest for an opted-in user', async () => {
    await enqueueDailyDigests([{ id: 'u1', digestOptIn: true }], '2026-12-01');
    await new Promise((resolve) => setTimeout(resolve, 250)); // give Redis a moment

    const jobs = await digestQueue.getJobs(['waiting']);
    expect(jobs.map((job) => job.data.userId)).toContain('u1');
  });
});
