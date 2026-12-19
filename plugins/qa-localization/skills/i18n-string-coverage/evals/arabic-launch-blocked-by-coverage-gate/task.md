# Translation gate blocks the Arabic launch and let English-only returns text through

## Problem Description

`scripts/i18n-gate.js` runs on every pull request. It exists so customers never
see text that skipped translation. Right now it is wrong in both directions:

- PR #1187 adds Arabic. The translators deliver in batches over the next six
  weeks, so `locales/ar.json` is partial and will stay partial for a while. The
  gate is red on that PR and on every PR rebased onto it.
- PR #1190 merged last week with a green gate and put English-only text on the
  returns screen for our German and French customers
  (`src/components/ReturnLabel.jsx`).

Notes from the PR threads are in `notes/gate-threads.md`, including a suggestion
from Sami on how to unblock Arabic.

## Output Specification

- Rework `scripts/i18n-gate.js` so it stops what it should stop and lets the
  Arabic work merge now and keep merging as batches land.
- Fix `src/components/ReturnLabel.jsx` and the locale files it needs.
- Update `test/i18n-gate.test.js` to cover the new behaviour. `npm test` must pass.
- Run the gate on the repository as you leave it and include its output in your
  answer.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "test": "node --test",
    "i18n:gate": "node scripts/i18n-gate.js"
  }
}

=============== FILE: scripts/i18n-gate.js ===============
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

=============== FILE: test/i18n-gate.test.js ===============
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

=============== FILE: locales/en.json ===============
{
  "nav.home": "Home",
  "nav.orders": "Orders",
  "orders.title": "Your orders",
  "orders.empty": "You have no orders yet",
  "orders.track": "Track package",
  "returns.title": "Return an item",
  "returns.locations": "Find a drop-off point",
  "checkout.pay": "Pay now",
  "checkout.total": "Total",
  "checkout.secure": "Secure checkout"
}

=============== FILE: locales/de.json ===============
{
  "nav.home": "Startseite",
  "nav.orders": "Bestellungen",
  "orders.title": "Deine Bestellungen",
  "orders.empty": "Du hast noch keine Bestellungen",
  "orders.track": "Sendung verfolgen",
  "returns.title": "Artikel zurücksenden",
  "returns.locations": "Abgabestelle finden",
  "checkout.pay": "Jetzt bezahlen",
  "checkout.total": "Gesamt",
  "checkout.secure": "Sicherer Checkout"
}

=============== FILE: locales/fr.json ===============
{
  "nav.home": "Accueil",
  "nav.orders": "Commandes",
  "orders.title": "Vos commandes",
  "orders.empty": "Vous n'avez pas encore de commande",
  "orders.track": "Suivre le colis",
  "returns.title": "Retourner un article",
  "returns.locations": "Trouver un point de dépôt",
  "checkout.pay": "Payer maintenant",
  "checkout.total": "Total",
  "checkout.secure": "Paiement sécurisé"
}

=============== FILE: locales/ar.json ===============
{
  "nav.home": "الرئيسية",
  "nav.orders": "الطلبات",
  "orders.title": "طلباتك",
  "orders.empty": "لا توجد طلبات بعد",
  "checkout.pay": "ادفع الآن",
  "checkout.total": "المجموع"
}

=============== FILE: src/components/ReturnLabel.jsx ===============
import { useTranslation } from 'react-i18next';

export function ReturnLabel() {
  const { t } = useTranslation();
  return (
    <section className="return-label" data-testid="return-label">
      <h2>{t('returns.title')}</h2>
      <button type="button" onClick={() => window.print()}>Print return label</button>
      <p>Drop it at any partner location within 14 days.</p>
      <a href="https://carrier.example/locations" target="_blank" rel="noreferrer">
        {t('returns.locations')}
      </a>
    </section>
  );
}

=============== FILE: notes/gate-threads.md ===============
# PR #1187 (Arabic)

> gate: ar is at 60%. Blocking.

Sami: "Easiest fix: give the gate a per-locale minimum. ar: 60, everything else
stays at 100. We raise ar's number as each batch lands."

# PR #1190 (returns label)

> gate: de 100%, fr 100%. Passed.

Support, a week later: German and French customers see "Print return label" and
"Drop it at any partner location within 14 days." in English.
