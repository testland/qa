'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderSparkline } = require('../src/sparkline');

test('renders an svg element', () => {
  const svg = renderSparkline([1, 3, 2]);
  assert.match(svg, /^<svg /);
  assert.match(svg, /aria-label="Trend"/);
});
