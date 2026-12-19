import { clipStore } from './clip-store.js';

export const TEAMS_EXTENSION_ID = 'hjkpmeaoinbcgfdlpkmnhcgoaijbfpme';

export function handleExternal(message, sender, sendResponse) {
  if (sender.id !== TEAMS_EXTENSION_ID) return;
  if (message?.type === 'clips.export') {
    sendResponse({ clips: clipStore.all() });
  }
}

chrome.runtime.onMessageExternal.addListener(handleExternal);

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type !== 'clips.save') return;
  const clip = clipStore.save(message.text, sender.tab?.url ?? null);
  sendResponse({ ok: true, id: clip.id });
});
