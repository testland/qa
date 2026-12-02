// Prints the flag combinations to test: the production baseline first, then
// each non-production value on its own, then the declared interactions.
// Output: compact JSON array of {name, flags}.
import { readFileSync } from 'node:fs';

const matrix = JSON.parse(readFileSync(process.argv[2] ?? 'tests/flag-matrix.json', 'utf8'));
const flags = Object.entries(matrix.flags);
const baseline = Object.fromEntries(flags.map(([k, spec]) => [k, spec.production]));
const out = [{ name: 'baseline', flags: baseline }];
const seen = new Set([JSON.stringify(baseline)]);
const add = (name, overrides) => {
  const combo = { ...baseline, ...overrides };
  const key = JSON.stringify(combo);
  if (!seen.has(key)) { seen.add(key); out.push({ name, flags: combo }); }
};

for (const [k, spec] of flags) {
  for (const v of spec.values) if (v !== spec.production) add(`${k}=${v}`, { [k]: v });
}
for (const tuple of matrix.interactions ?? []) {
  const product = tuple.reduce((acc, k) => acc.flatMap((o) => matrix.flags[k].values.map((v) => ({ ...o, [k]: v }))), [{}]);
  for (const o of product) add(Object.entries(o).map(([k, v]) => `${k}=${v}`).join('+'), o);
}

process.stdout.write(JSON.stringify(out));
