const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { coverage, gate } = require('../scripts/i18n-gate');

test('coverage counts the english keys present in a locale', () => {
  assert.equal(coverage({ a: 'A', b: 'B' }, { a: 'x' }), 50);
});

test('a complete locale passes the gate', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-'));
  fs.writeFileSync(path.join(dir, 'en.json'), JSON.stringify({ a: 'A' }));
  fs.writeFileSync(path.join(dir, 'de.json'), JSON.stringify({ a: 'Ä' }));
  assert.deepEqual(gate(dir), []);
});
