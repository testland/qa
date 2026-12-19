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
