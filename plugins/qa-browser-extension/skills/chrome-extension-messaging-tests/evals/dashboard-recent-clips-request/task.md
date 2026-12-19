# Let the web dashboard ask the extension for the user's recent clips

## Problem Description

Clipkeep is our MV3 Chrome extension for saving text clips. The web dashboard at
`https://app.clipkeep.io` wants to show the user's ten most recent clips without a
server round trip, by asking the installed extension directly. Product also wants
the dashboard to update live when a clip is saved while a dashboard tab is open.

Right now the only outside caller is our companion extension, Clipkeep for Teams
(ID `hjkpmeaoinbcgfdlpkmnhcgoaijbfpme`). Enterprise customers install it next to
ours and it has called `clips.export` since launch. Nothing in the manifest
mentions outside callers yet.

Messaging code is tested with `node --test` against the small fake of the
`chrome` API in `test/fake-chrome.js`. Only `https://app.clipkeep.io` may read
clips; no other site should get anything back.

## Output Specification

- Update `manifest.json` and `src/background.js` so the dashboard can send
  `{ type: 'clips.recent' }` and receive `{ clips: [...] }`, newest first, at most
  ten.
- Implement the live update in whatever way the platform allows, and say in
  ANSWER.md how the dashboard page should call it.
- Extend `test/external.test.js` (keep the existing tests) to cover who can and
  cannot reach the extension after your change. Extend the fake if you need to.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "clipkeep-extension",
  "version": "2.4.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: manifest.json ===============
{
  "manifest_version": 3,
  "name": "Clipkeep",
  "version": "2.4.0",
  "background": { "service_worker": "src/background.js", "type": "module" },
  "permissions": ["storage", "contextMenus"],
  "action": { "default_popup": "popup.html" },
  "content_scripts": [
    { "matches": ["<all_urls>"], "js": ["src/content.js"] }
  ]
}

=============== FILE: src/clip-store.js ===============
let nextId = 1;
const clips = [];

export const clipStore = {
  save(text, sourceUrl) {
    const clip = { id: nextId++, text, sourceUrl };
    clips.push(clip);
    return { ...clip };
  },
  all() {
    return clips.map((c) => ({ ...c }));
  },
  reset() {
    clips.length = 0;
    nextId = 1;
  },
};

=============== FILE: src/background.js ===============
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

=============== FILE: test/fake-chrome.js ===============
// Minimal stand-in for the parts of chrome.runtime the background uses.
const listeners = { message: [], messageExternal: [], connectExternal: [] };

const event = (list) => ({
  addListener: (fn) => list.push(fn),
  removeListener: (fn) => list.splice(list.indexOf(fn), 1),
});

globalThis.chrome = {
  runtime: {
    id: 'clipkeepmainextensionidaaaaaaaaa',
    onMessage: event(listeners.message),
    onMessageExternal: event(listeners.messageExternal),
    onConnectExternal: event(listeners.connectExternal),
  },
};

// Delivers a one-shot message and resolves with the first response, or
// undefined when no listener answers.
export function dispatch(kind, message, sender) {
  return new Promise((resolve) => {
    let keepOpen = false;
    for (const fn of listeners[kind]) {
      if (fn(message, sender, resolve) === true) keepOpen = true;
    }
    if (!keepOpen) setImmediate(() => resolve(undefined));
  });
}

=============== FILE: test/external.test.js ===============
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { dispatch } from './fake-chrome.js';
import { TEAMS_EXTENSION_ID } from '../src/background.js';
import { clipStore } from '../src/clip-store.js';

beforeEach(() => clipStore.reset());

test('Teams companion can export every clip', async () => {
  clipStore.save('first', 'https://example.com/a');
  const response = await dispatch('messageExternal', { type: 'clips.export' }, { id: TEAMS_EXTENSION_ID });
  assert.deepEqual(response, { clips: [{ id: 1, text: 'first', sourceUrl: 'https://example.com/a' }] });
});

test('an unknown extension gets nothing', async () => {
  const response = await dispatch('messageExternal', { type: 'clips.export' }, { id: 'someotherextensionidbbbbbbbbbbbb' });
  assert.equal(response, undefined);
});
