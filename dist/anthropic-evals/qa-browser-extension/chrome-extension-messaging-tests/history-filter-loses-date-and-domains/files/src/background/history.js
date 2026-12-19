import { visits } from './visit-log.js';

export function queryHistory(msg) {
  const since = msg.since.getTime();
  // No domain ticked means "all domains".
  const byDomain = msg.domains && msg.domains.size > 0;
  return visits
    .filter((v) => v.at >= since)
    .filter((v) => !byDomain || msg.domains.has(new URL(v.url).hostname))
    .map((v) => ({ url: v.url, at: v.at }));
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'history.query') return;
  sendResponse({ visits: queryHistory(msg) });
});
