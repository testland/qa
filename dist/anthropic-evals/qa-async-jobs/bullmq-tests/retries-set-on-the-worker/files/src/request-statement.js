import { statementQueue } from './queues.js';

export async function requestStatementPdf(accountId, month) {
  return statementQueue.add(
    'statement',
    { accountId, month },
    { jobId: `statement:${accountId}:${month}`, removeOnComplete: 1000, removeOnFail: 5000 },
  );
}
