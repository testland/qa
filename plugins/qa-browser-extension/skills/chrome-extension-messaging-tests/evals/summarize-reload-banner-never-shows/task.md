# "Reload this tab" banner never appears when Summarize can't reach the page

## Problem Description

Pagebrief's popup has a Summarize button. It asks the content script in the
active tab for the page text. On tabs that were already open before the user
installed the extension, and on pages where content scripts can't run, there is
no content script to answer, so by design we show a "Reload this tab to use
Summarize" banner instead.

`test/summarize.test.js` covers both the normal case and the banner case, and both
pass. In real Chrome the banner never shows: users click Summarize on an old tab
and nothing happens at all. Support has about thirty tickets on this.

The popup talks to tabs through the shared helper in `src/lib/messaging.js`; the
settings page uses the same helper.

## Output Specification

- Fix the code so the banner appears in Chrome when the tab has no content script.
- Fix the test setup so this case is modelled the way Chrome actually behaves and
  the suite would have caught the bug. Keep the normal-case test.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "pagebrief",
  "version": "0.9.4",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/lib/messaging.js ===============
// Sends a one-off message to the content script in a tab.
// Chrome reports a tab with no receiver through runtime.lastError.
export async function sendToTab(tabId, message) {
  const response = await chrome.tabs.sendMessage(tabId, message);
  if (chrome.runtime.lastError) {
    return { ok: false, reason: 'no-receiver' };
  }
  return { ok: true, response };
}

=============== FILE: src/popup/summarize.js ===============
import { sendToTab } from '../lib/messaging.js';

export function firstSentences(text, count = 2) {
  return text.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, count).join(' ');
}

export async function summarizeActiveTab(ui) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const result = await sendToTab(tab.id, { type: 'page.extract' });
  if (!result.ok) {
    ui.showBanner('Reload this tab to use Summarize');
    return null;
  }
  const summary = firstSentences(result.response.text);
  ui.showSummary(summary);
  return summary;
}

=============== FILE: src/content/extract.js ===============
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type !== 'page.extract') return;
  sendResponse({ text: document.body.innerText.slice(0, 20000) });
});

=============== FILE: test/fake-chrome.js ===============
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

=============== FILE: test/summarize.test.js ===============
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setActiveTab, injectContentScript, reset } from './fake-chrome.js';
import { summarizeActiveTab } from '../src/popup/summarize.js';

function fakeUi() {
  const calls = [];
  return {
    calls,
    showBanner: (text) => calls.push(['banner', text]),
    showSummary: (text) => calls.push(['summary', text]),
  };
}

beforeEach(() => reset());

test('summarizes the page when the content script answers', async () => {
  injectContentScript(1, (_msg, _sender, sendResponse) => {
    sendResponse({ text: 'One. Two. Three.' });
  });
  const ui = fakeUi();
  const summary = await summarizeActiveTab(ui);
  assert.ok(summary);
  assert.equal(ui.calls[0][0], 'summary');
});

test('shows the reload banner when the tab has no content script', async () => {
  setActiveTab(7);
  const ui = fakeUi();
  await summarizeActiveTab(ui);
  assert.deepEqual(ui.calls, [['banner', 'Reload this tab to use Summarize']]);
});
