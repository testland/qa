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
