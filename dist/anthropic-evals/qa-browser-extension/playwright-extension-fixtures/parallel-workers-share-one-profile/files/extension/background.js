chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('welcome.html') });
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'save') return;
  chrome.storage.sync.get({ savedCount: 0 }).then(({ savedCount }) =>
    chrome.storage.sync.set({ savedCount: savedCount + 1 }).then(() => sendResponse(savedCount + 1)),
  );
  return true;
});
