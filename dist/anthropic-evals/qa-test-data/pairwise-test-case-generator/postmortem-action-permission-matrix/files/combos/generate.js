'use strict';

// Builds combos/cases.json from combos/model.json so that every pair of
// values across every two parameters appears in at least one row.
// Deterministic: same model in, same rows out.
const fs = require('node:fs');
const path = require('node:path');

const model = JSON.parse(fs.readFileSync(path.join(__dirname, 'model.json'), 'utf8'));
const names = Object.keys(model.parameters);

const excluded = (row) =>
  model.exclude.some((rule) => Object.entries(rule).every(([k, vals]) => vals.includes(row[k])));

function* product(i = 0, row = {}) {
  if (i === names.length) return yield { ...row };
  for (const v of model.parameters[names[i]]) {
    row[names[i]] = v;
    yield* product(i + 1, row);
  }
}

function pairsOf(row) {
  const out = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      out.push(`${names[i]}=${row[names[i]]}|${names[j]}=${row[names[j]]}`);
    }
  }
  return out;
}

const candidates = [...product()].filter((row) => !excluded(row));
const uncovered = new Set(candidates.flatMap(pairsOf));
const cases = [];
while (uncovered.size > 0) {
  let best = null;
  let bestGain = 0;
  for (const row of candidates) {
    const gain = pairsOf(row).filter((p) => uncovered.has(p)).length;
    if (gain > bestGain) [best, bestGain] = [row, gain];
  }
  cases.push(best);
  for (const p of pairsOf(best)) uncovered.delete(p);
}

const out = '[\n' + cases.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n]\n';
fs.writeFileSync(path.join(__dirname, 'cases.json'), out);
console.log(`${cases.length} cases from ${candidates.length} allowed combinations`);
