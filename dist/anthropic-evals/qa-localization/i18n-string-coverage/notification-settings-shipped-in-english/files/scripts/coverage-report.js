const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

function flatten(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, prefix + k + '.') : [prefix + k]
  );
}

function readLocale(code, dir = path.join(ROOT, 'locales')) {
  return new Set(flatten(JSON.parse(fs.readFileSync(path.join(dir, code + '.json'), 'utf8'))));
}

function report(dir = path.join(ROOT, 'locales')) {
  const en = readLocale('en', dir);
  const rows = [{ locale: 'en', pct: 100, missing: 0 }];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'en.json')) {
    const code = path.basename(file, '.json');
    const keys = readLocale(code, dir);
    const missing = [...en].filter((k) => !keys.has(k));
    rows.push({ locale: code, pct: Math.round((1000 * (en.size - missing.length)) / en.size) / 10, missing: missing.length });
  }
  return rows;
}

function toMarkdown(rows) {
  return ['| Locale | Coverage | Missing |', '|---|---:|---:|', ...rows.map((r) => `| ${r.locale} | ${r.pct}% | ${r.missing} |`)].join('\n');
}

if (require.main === module) console.log(toMarkdown(report()));

module.exports = { flatten, report, toMarkdown };
