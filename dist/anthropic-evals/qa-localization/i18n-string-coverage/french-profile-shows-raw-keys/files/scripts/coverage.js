const fs = require('node:fs');
const path = require('node:path');

const LOCALES = path.join(__dirname, '..', 'locales');

function load(code) {
  return JSON.parse(fs.readFileSync(path.join(LOCALES, code + '.json'), 'utf8'));
}

function flatten(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, prefix + k + '.') : [prefix + k]
  );
}

function coverage(en, other) {
  const pct = Math.round((1000 * flatten(other).length) / flatten(en).length) / 10;
  return Math.min(100, pct);
}

if (require.main === module) {
  const en = load('en');
  for (const code of ['de', 'fr', 'he']) console.log(`${code}: ${coverage(en, load(code))}%`);
}

module.exports = { load, flatten, coverage };
