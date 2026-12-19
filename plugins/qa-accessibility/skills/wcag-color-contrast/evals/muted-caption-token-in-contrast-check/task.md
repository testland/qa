# Add the new muted caption colour to the CI contrast check

## Problem Description

Design added a new token, `color-text-muted`, for figure captions and for the
footer line on cards (`src/components/figure.css`, `src/components/card.css`). It
goes out with the next release.

We have a contrast check that runs in CI (`npm run check:contrast`, which runs
`scripts/check-tokens.mjs`) and fails the build when a text/background pair is
below the WCAG AA minimum. It is green today. Please add the new token to it,
covering the places it is actually used, and tell me whether the new colour is
good to ship.

## Output Specification

- Update `scripts/check-tokens.mjs` (and `scripts/contrast.mjs` if needed) so the
  check covers the new token where it is used.
- Add tests for any behaviour you change to `test/contrast.test.mjs`. Do not
  delete the existing tests. `npm test` must pass. No new dependencies.
- Write `docs/contrast-report.md`: every pair the check now covers, its computed
  ratio, the minimum it needs, and pass or fail, plus your recommendation for the
  new token.
- `npm run check:contrast` may exit non-zero if something really fails; say so
  in the report.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "design-tokens",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "check:contrast": "node scripts/check-tokens.mjs"
  }
}

=============== FILE: tokens/light.json ===============
{
  "color-bg-default": "#ffffff",
  "color-bg-subtle": "#f6f8fa",
  "color-text-primary": "#1f2328",
  "color-text-secondary": "#59636e",
  "color-text-muted": "rgba(31, 35, 40, 0.55)",
  "color-link": "#0969da",
  "color-danger-fg": "#d1242f",
  "color-border-default": "#d1d9e0"
}

=============== FILE: tokens/dark.json ===============
{
  "color-bg-default": "#0d1117",
  "color-bg-subtle": "#161b22",
  "color-text-primary": "#e6edf3",
  "color-text-secondary": "#7d8590",
  "color-text-muted": "rgba(230, 237, 243, 0.5)",
  "color-link": "#1f6feb",
  "color-danger-fg": "#f85149",
  "color-border-default": "#30363d"
}

=============== FILE: tokens/README.md ===============
# Tokens

`light.json` is the default theme. `dark.json` is applied when the user picks
dark mode in settings or the OS prefers dark; it sets every colour listed here.
Both are compiled to CSS custom properties by the build (`--<token-name>`).

=============== FILE: src/components/figure.css ===============
.figure {
  background: var(--color-bg-default);
}

.figure-caption {
  color: var(--color-text-muted);
  font-size: 13px;
  line-height: 18px;
  font-weight: 400;
}

=============== FILE: src/components/card.css ===============
.card {
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border-default);
  border-radius: 8px;
}

.card-footer {
  color: var(--color-text-muted);
  font-size: 12px;
  font-weight: 400;
}

=============== FILE: scripts/contrast.mjs ===============
// WCAG 2.x contrast helpers used by the CI token check.

export function parseColor(value) {
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) {
    return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
  }
  const m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    // Alpha only changes how the colour layers on the page, not the colour
    // itself, so the check measures the RGB channels.
    const [r, g, b] = m[1].split(',').map((s) => Number(s.trim()));
    return [r, g, b];
  }
  throw new Error(`Unsupported colour: ${value}`);
}

function channel(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance([r, g, b]) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(fg, bg) {
  const a = relativeLuminance(parseColor(fg));
  const b = relativeLuminance(parseColor(bg));
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

=============== FILE: scripts/check-tokens.mjs ===============
import { readFileSync } from 'node:fs';
import { contrastRatio } from './contrast.mjs';

const tokens = JSON.parse(readFileSync(new URL('../tokens/light.json', import.meta.url), 'utf8'));

// [foreground, background, minimum ratio]
const PAIRS = [
  ['color-text-primary', 'color-bg-default', 4.5],
  ['color-text-primary', 'color-bg-subtle', 4.5],
  ['color-text-secondary', 'color-bg-default', 4.5],
  ['color-text-secondary', 'color-bg-subtle', 4.5],
  ['color-link', 'color-bg-default', 4.5],
  ['color-danger-fg', 'color-bg-default', 4.5],
];

let failed = 0;
for (const [fg, bg, min] of PAIRS) {
  const ratio = contrastRatio(tokens[fg], tokens[bg]);
  const ok = ratio >= min;
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${fg} on ${bg}: ${ratio.toFixed(2)} (min ${min})`);
}
process.exit(failed ? 1 : 0);

=============== FILE: test/contrast.test.mjs ===============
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
