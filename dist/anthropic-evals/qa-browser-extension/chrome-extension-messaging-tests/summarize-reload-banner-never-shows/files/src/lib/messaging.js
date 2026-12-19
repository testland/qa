// Sends a one-off message to the content script in a tab.
// Chrome reports a tab with no receiver through runtime.lastError.
export async function sendToTab(tabId, message) {
  const response = await chrome.tabs.sendMessage(tabId, message);
  if (chrome.runtime.lastError) {
    return { ok: false, reason: 'no-receiver' };
  }
  return { ok: true, response };
}
