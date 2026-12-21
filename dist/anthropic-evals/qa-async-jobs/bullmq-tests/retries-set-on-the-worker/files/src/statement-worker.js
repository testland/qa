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
