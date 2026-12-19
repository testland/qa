chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'page.extract') return;
  sendResponse({ text: document.body.innerText.slice(0, 20000) });
});
