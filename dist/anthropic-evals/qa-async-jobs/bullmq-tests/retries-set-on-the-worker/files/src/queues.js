import { Queue } from 'bullmq';
import { connection } from './connection.js';

export const statementQueue = new Queue('statement-pdf', { connection });
