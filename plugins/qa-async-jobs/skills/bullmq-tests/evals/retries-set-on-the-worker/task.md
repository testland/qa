# Statement PDFs were not retried during the renderer deploy

## Problem Description

During last night's renderer deploy the renderer answered 503 for about a minute,
and 312 statement PDF jobs went straight to failed. The worker is supposed to retry
renderer hiccups five times with exponential backoff starting at 2 seconds, but
every failed job shows `attemptsMade: 1`. Someone re-ran them by hand from the
dashboard this morning. Notes are in `docs/incident-2026-12-02.md`.

Find out why nothing was retried, fix it so a renderer outage gets the intended
retries, and add a test that would have failed before your fix. CI runs the tests
against a Redis service on localhost:6379.

## Output Specification

Change the code under `src/` as needed and add the test(s) under `test/`. Keep the
existing producer behaviour (one job per account and month, same retention
settings) and keep the existing test passing.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "statements",
  "version": "1.14.2",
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

export const statementQueue = new Queue('statement-pdf', { connection });

=============== FILE: src/request-statement.js ===============
import { statementQueue } from './queues.js';

export async function requestStatementPdf(accountId, month) {
  return statementQueue.add(
    'statement',
    { accountId, month },
    { jobId: `statement:${accountId}:${month}`, removeOnComplete: 1000, removeOnFail: 5000 },
  );
}

=============== FILE: src/statement-worker.js ===============
import { Worker } from 'bullmq';
import { connection } from './connection.js';
import { renderStatement } from './render-statement.js';

export function startStatementWorker(processor = renderStatement) {
  return new Worker('statement-pdf', processor, {
    connection,
    concurrency: 2,
    // the renderer has short outages during deploys: retry 5 times, 2s, 4s, 8s, ...
    attempts: 5,
    backoff: { type: 'exponential', delay: 2000 },
  });
}

=============== FILE: src/render-statement.js ===============
export class RendererUnavailable extends Error {}

export async function renderStatement(job) {
  const { accountId, month } = job.data;
  const res = await fetch(`${process.env.RENDERER_URL}/statements/${accountId}/${month}`, { method: 'POST' });
  if (res.status === 502 || res.status === 503) {
    throw new RendererUnavailable(`renderer unavailable (${res.status})`);
  }
  if (!res.ok) throw new Error(`renderer returned ${res.status}`);
  return (await res.json()).url;
}

=============== FILE: docs/incident-2026-12-02.md ===============
# Statements missing after the 02:10 renderer deploy

- 02:10-02:11 the renderer returned 503 while its pods rolled.
- 312 `statement-pdf` jobs moved to failed in that minute. Every one shows
  `attemptsMade: 1` and failedReason `renderer unavailable (503)`.
- None of them was retried, although the worker is configured for 5 attempts
  with exponential backoff.
- Recovered by hand with "Retry all failed" in the queue dashboard at 08:40.

=============== FILE: test/request-statement.test.js ===============
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { statementQueue } from '../src/queues.js';
import { requestStatementPdf } from '../src/request-statement.js';

describe('requestStatementPdf', () => {
  beforeEach(async () => {
    await statementQueue.drain();
  });

  afterAll(async () => {
    await statementQueue.close();
  });

  it('enqueues one statement job per account and month', async () => {
    await requestStatementPdf('acc_1', '2026-11');
    await requestStatementPdf('acc_1', '2026-11');

    const jobs = await statementQueue.getJobs(['waiting']);
    expect(jobs).toHaveLength(1);
    expect(jobs[0].data).toEqual({ accountId: 'acc_1', month: '2026-11' });
  });
});
