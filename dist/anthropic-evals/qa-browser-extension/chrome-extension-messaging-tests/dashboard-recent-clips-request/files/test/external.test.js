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
