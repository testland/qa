import { Queue } from 'bullmq';
import { connection } from './connection.js';

export const digestQueue = new Queue('email-digest', { connection });
