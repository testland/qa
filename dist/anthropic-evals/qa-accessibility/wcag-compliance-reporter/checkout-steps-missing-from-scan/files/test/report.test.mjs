import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from '../scripts/report.mjs';

const violation = (n) => ({ id: 'image-alt', impact: 'critical', tags: ['wcag2a', 'wcag111'], nodes: Array.from({ length: n }, (_, i) => ({ target: [`img:nth-of-type(${i + 1})`] })) });

test('a page with violations is listed as failing', () => {
  const s = summarize({ pages: [{ url: '/a', violations: [violation(2)] }, { url: '/b', violations: [] }] });
  assert.deepEqual(s.failingPages, ['/a']);
  assert.equal(s.verdict, 'Not conformant');
});

test('counts every page in the scan', () => {
  const s = summarize({ pages: [{ url: '/a', violations: [] }, { url: '/b', violations: [] }] });
  assert.equal(s.pages, 2);
});
