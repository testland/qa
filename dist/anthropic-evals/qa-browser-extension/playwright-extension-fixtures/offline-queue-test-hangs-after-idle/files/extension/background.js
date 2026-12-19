const BADGE_ALARM = 'badge-refresh';

async function readQueue() {
  const { queue = [] } = await chrome.storage.local.get('queue');
  return queue;
}

globalThis.enqueue = async (item) => {
  const queue = await readQueue();
  queue.push(item);
  await chrome.storage.local.set({ queue });
};

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(BADGE_ALARM, { periodInMinutes: 0.5 });
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== BADGE_ALARM) return;
  const queue = await readQueue();
  await chrome.action.setBadgeText({ text: queue.length ? String(queue.length) : '' });
});
