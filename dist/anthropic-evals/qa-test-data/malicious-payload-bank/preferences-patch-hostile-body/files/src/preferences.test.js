'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { applyPreferencesPatch, DEFAULTS } = require('./preferences');

test('changes a top-level preference', () => {
  const result = applyPreferencesPatch(DEFAULTS, '{"theme":"dark"}');
  assert.equal(result.ok, true);
  assert.equal(result.preferences.theme, 'dark');
  assert.equal(result.preferences.locale, 'en-US');
});

test('changes one nested key and keeps its siblings', () => {
  const result = applyPreferencesPatch(DEFAULTS, '{"notifications":{"push":true}}');
  assert.deepEqual(result.preferences.notifications, { email: true, push: true, digest: 'weekly' });
});

test('does not mutate the stored preferences', () => {
  const stored = structuredClone(DEFAULTS);
  applyPreferencesPatch(stored, '{"layout":{"density":"compact"}}');
  assert.equal(stored.layout.density, 'comfortable');
});

test('rejects a body that is not JSON', () => {
  assert.equal(applyPreferencesPatch(DEFAULTS, '{theme:dark}').code, 'INVALID_JSON');
});
