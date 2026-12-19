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
