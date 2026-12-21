import { enqueueDailyDigests } from './digest.js';
import { activeUsers } from './users.js';

export async function runDigestCron(now = new Date()) {
  const date = now.toISOString().slice(0, 10);
  await enqueueDailyDigests(await activeUsers(), date);
}
