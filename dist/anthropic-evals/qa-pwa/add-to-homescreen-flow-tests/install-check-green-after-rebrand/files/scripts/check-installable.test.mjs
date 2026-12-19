import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkManifest } from './check-installable.mjs';

const load = (name) =>
  JSON.parse(readFileSync(new URL(`../public/${name}`, import.meta.url), 'utf8'));

test('shipped manifest is installable', () => {
  assert.deepEqual(checkManifest(load('manifest.webmanifest')), []);
});
