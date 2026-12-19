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
