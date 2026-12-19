const DAY_MS = 24 * 60 * 60 * 1000;

export async function requestHistory({ days, domains }) {
  const message = {
    type: 'history.query',
    since: new Date(Date.now() - days * DAY_MS),
    domains: new Set(domains),
  };
  return chrome.runtime.sendMessage(message);
}
