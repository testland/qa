# Pin the weekly-email sparklines before we swap the path code

## Problem Description

The weekly KPI email embeds one inline SVG sparkline per metric, produced by
`src/sparkline.js` and assembled by `src/kpiEmail.js`. Next sprint we replace
the hand-written path building with a vendored copy of a line-generator library,
and the email team wants a guarantee that the swap does not change what
subscribers see.

Right now the only test checks that the output starts with `<svg`. Before
anyone touches the path code, I want tests that lock down what the renderer
produces today for real data, so the refactor PR either keeps them green or
shows exactly what changed. `fixtures/kpis.json` is last week's real payload.

There is no snapshot library in this project and we are not adding
dependencies.

## Output Specification

- Add tests under `test/` (golden files under `test/golden/` if you use them)
  that pin the current output of `renderSparkline` and `renderKpiEmail`, and
  check that the drawn line actually follows the data.
- `npm test` (`node --test`) must pass when you are done.
- Do not change anything under `src/`. If you find behaviour you think is
  wrong, do not lock it in silently: write it up in `docs/sparkline-findings.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "kpi-mailer",
  "version": "3.2.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}

=============== FILE: src/sparkline.js ===============
'use strict';

let nextId = 0;

function linearScale(d0, d1, r0, r1) {
  const span = d1 - d0 || 1;
  return (v) => r0 + ((v - d0) / span) * (r1 - r0);
}

function renderSparkline(values, { width = 120, height = 32, color = '#2563eb', label = 'Trend' } = {}) {
  const id = ++nextId;
  const clipId = `spark-clip-${id}`;
  const gradId = `spark-grad-${id}`;
  const x = (i) => (i / (values.length - 1)) * width;
  const y = linearScale(Math.min(...values), Math.max(...values), height - 2, 2);
  const pts = values.map((v, i) => [x(i), y(v)]);
  const line = pts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const [lx, ly] = pts[pts.length - 1];
  return [
    `<svg class="sparkline" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">`,
    '  <defs>',
    `    <clipPath id="${clipId}"><rect width="${width}" height="${height}"/></clipPath>`,
    `    <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">`,
    `      <stop offset="0%" stop-color="${color}" stop-opacity="0.35"/>`,
    `      <stop offset="100%" stop-color="${color}" stop-opacity="0"/>`,
    '    </linearGradient>',
    '  </defs>',
    `  <g clip-path="url(#${clipId})">`,
    `    <path class="area" d="${area}" fill="url(#${gradId})"/>`,
    `    <path class="line" d="${line}" fill="none" stroke="${color}" stroke-width="1.5"/>`,
    '  </g>',
    `  <circle class="last" cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="2" fill="${color}"/>`,
    '</svg>',
  ].join('\n');
}

module.exports = { renderSparkline };

=============== FILE: src/kpiEmail.js ===============
'use strict';

const { renderSparkline } = require('./sparkline');

function renderKpiEmail(kpis) {
  const rows = kpis.map((k) => {
    const latest = k.weekly[k.weekly.length - 1];
    const chart = renderSparkline(k.weekly, { label: `${k.name}, last ${k.weekly.length} weeks` });
    return `<tr><td class="kpi-name">${k.name}</td><td class="kpi-value">${latest}</td><td class="kpi-chart">${chart}</td></tr>`;
  });
  return `<table class="kpis">\n${rows.join('\n')}\n</table>`;
}

module.exports = { renderKpiEmail };

=============== FILE: fixtures/kpis.json ===============
[
  { "name": "Active accounts", "weekly": [1204, 1219, 1231, 1228, 1250, 1266, 1271, 1290] },
  { "name": "Trial signups", "weekly": [88, 102, 95, 131, 117, 109, 124, 140] },
  { "name": "Churned accounts", "weekly": [14, 11, 17, 9, 12, 10, 13, 8] },
  { "name": "Support tickets", "weekly": [310, 295, 342, 288, 301, 297, 275, 262] },
  { "name": "Referral signups", "weekly": [21] }
]

=============== FILE: test/sparkline.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { renderSparkline } = require('../src/sparkline');

test('renders an svg element', () => {
  const svg = renderSparkline([1, 3, 2]);
  assert.match(svg, /^<svg /);
  assert.match(svg, /aria-label="Trend"/);
});
