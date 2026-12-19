const contentScripts = new Map(); // tabId -> onMessage listener
let activeTabId = 1;

globalThis.chrome = {
  runtime: { lastError: undefined },
  tabs: {
    async query() {
      return [{ id: activeTabId }];
    },
    async sendMessage(tabId, message) {
      chrome.runtime.lastError = undefined;
      const listener = contentScripts.get(tabId);
      if (!listener) {
        chrome.runtime.lastError = {
          message: 'Could not establish connection. Receiving end does not exist.',
        };
        return undefined;
      }
      return new Promise((resolve) => listener(message, { id: 'pagebrief' }, resolve));
    },
  },
};

export function setActiveTab(id) {
  activeTabId = id;
}
export function injectContentScript(tabId, listener) {
  contentScripts.set(tabId, listener);
}
export function reset() {
  contentScripts.clear();
  activeTabId = 1;
}
