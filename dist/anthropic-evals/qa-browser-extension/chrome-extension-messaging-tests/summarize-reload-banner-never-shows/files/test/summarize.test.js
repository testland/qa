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
