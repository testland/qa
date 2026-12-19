import test from 'node:test';
import assert from 'node:assert/strict';
import { parseColor, contrastRatio } from '../scripts/contrast.mjs';

test('parses hex', () => {
  assert.deepEqual(parseColor('#0969da'), [9, 105, 218]);
});

test('parses rgb()', () => {
  assert.deepEqual(parseColor('rgb(255, 0, 0)'), [255, 0, 0]);
});

test('black on white is 21:1', () => {
  assert.equal(contrastRatio('#000000', '#ffffff').toFixed(2), '21.00');
});

test('#767676 on white just clears 4.5:1', () => {
  const r = contrastRatio('#767676', '#ffffff');
  assert.ok(r >= 4.5 && r < 4.6, `got ${r}`);
});
