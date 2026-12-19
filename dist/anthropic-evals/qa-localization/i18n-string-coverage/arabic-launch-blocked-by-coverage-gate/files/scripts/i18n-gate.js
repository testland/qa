const fs = require('node:fs');
const path = require('node:path');

function loadLocales(dir) {
  const out = {};
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith('.json')) out[path.basename(file, '.json')] = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  return out;
}

function coverage(en, other) {
  const keys = Object.keys(en);
  const have = keys.filter((k) => k in other);
  return Math.round((1000 * have.length) / keys.length) / 10;
}

function gate(dir) {
  const locales = loadLocales(dir);
  const failures = [];
  for (const [code, messages] of Object.entries(locales)) {
    if (code === 'en') continue;
    const pct = coverage(locales.en, messages);
    console.log(`${code}: ${pct}%`);
    if (pct < 100) failures.push(`${code} is at ${pct}%`);
  }
  return failures;
}

if (require.main === module) {
  const failures = gate(path.join(__dirname, '..', 'locales'));
  if (failures.length) {
    console.error('i18n gate failed:\n' + failures.join('\n'));
    process.exit(1);
  }
}

module.exports = { loadLocales, coverage, gate };
