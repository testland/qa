'use strict';

// Usage: node scripts/coverage-diff.js <current lcov.info> <baseline lcov.info>
const fs = require('node:fs');

function parse(text) {
  const out = {};
  let path = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('SF:')) { path = line.slice(3).trim(); out[path] = { lf: 0, lh: 0 }; }
    else if (path && line.startsWith('LF:')) out[path].lf = Number(line.slice(3));
    else if (path && line.startsWith('LH:')) out[path].lh = Number(line.slice(3));
  }
  return out;
}

const pct = (f) => (f.lf ? (100 * f.lh) / f.lf : 100);

const cur = parse(fs.readFileSync(process.argv[2], 'utf8'));
const base = parse(fs.readFileSync(process.argv[3], 'utf8'));

const rows = Object.keys(cur)
  .map((p) => ({ p, now: pct(cur[p]), d: base[p] ? pct(cur[p]) - pct(base[p]) : null }))
  .filter((r) => r.d === null || Math.abs(r.d) >= 0.5)
  .sort((a, b) => (a.d ?? -Infinity) - (b.d ?? -Infinity));

console.log('## Coverage diff vs main\n');
console.log('| File | Line % | Change |\n|---|---|---|');
for (const r of rows) {
  console.log(`| \`${r.p}\` | ${r.now.toFixed(1)} | ${r.d === null ? 'new file' : r.d.toFixed(1)} |`);
}
