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
