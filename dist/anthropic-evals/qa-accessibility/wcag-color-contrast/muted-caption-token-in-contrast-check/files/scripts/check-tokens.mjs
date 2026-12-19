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
