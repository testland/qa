# pwa_installed undercounts installs, and Install stops working after a dismiss

## Problem Description

Product compared our `pwa_installed` analytics event with `standalone_launch`
(sessions that start in the installed app window). Over the last 30 days we
logged 4,180 installs but 9,950 first launches from the installed app, so
installs are badly undercounted. Nobody trusts the install funnel any more.

Support also reports that users who close our install dialog without
installing can't get it back: the Install button stays on screen and clicking
it again does nothing (there's an uncaught promise rejection in the console).

All the install UI logic lives in `src/install-ui.js`. It is wired up in
`src/main.js` with the real `window`.

## Output Specification

- Fix `src/install-ui.js` so `pwa_installed` is a number product can trust and
  the Install button behaves correctly after the user's choice.
- Extend `test/install-ui.test.mjs` (`node --test`, no new packages) so these
  behaviours are pinned. Keep the existing test passing.
- `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "harbor-web",
  "version": "4.3.1",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/install-ui.js ===============
// Custom Install button for the PWA.
export function setupInstallUI({ win, button, track }) {
  let deferredPrompt = null;
  button.hidden = true;

  win.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // keep the mini-infobar away, we have our own button
    deferredPrompt = event;
    button.hidden = false;
  });

  button.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    track('install_prompt', { outcome });
    if (outcome === 'accepted') {
      track('pwa_installed', { via: 'button' });
      button.hidden = true;
    }
  });
}

=============== FILE: src/main.js ===============
import { setupInstallUI } from './install-ui.js';
import { track } from './analytics.js';

setupInstallUI({
  win: window,
  button: document.querySelector('#install'),
  track,
});

if (window.matchMedia('(display-mode: standalone)').matches) {
  track('standalone_launch');
}

=============== FILE: test/install-ui.test.mjs ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import { setupInstallUI } from '../src/install-ui.js';

function fakeButton() {
  const button = new EventTarget();
  button.hidden = false;
  return button;
}

function promptEvent(outcome) {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  event.prompt = async () => {};
  event.userChoice = Promise.resolve({ outcome, platform: outcome === 'accepted' ? 'web' : '' });
  return event;
}

test('Install button appears once the browser offers install', () => {
  const win = new EventTarget();
  const button = fakeButton();
  setupInstallUI({ win, button, track: () => {} });
  assert.equal(button.hidden, true);

  const event = promptEvent('accepted');
  win.dispatchEvent(event);

  assert.equal(button.hidden, false);
  assert.equal(event.defaultPrevented, true);
});
