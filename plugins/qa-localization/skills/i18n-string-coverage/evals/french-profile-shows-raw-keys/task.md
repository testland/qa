# French profile page shows "profile.title" while the coverage check says fr is 100%

## Problem Description

Ticket LOC-402: French users see raw keys - `profile.title`, `profile.edit` - on
the profile page. `scripts/coverage.js` and its test say French is complete, and
so are German and Hebrew. We renamed the `account` section to `profile` in
English in October.

The coverage numbers go to the translation vendor every Friday, and they are
starting the next German and Hebrew batches on Monday, so I need numbers we can
trust and a report they can work from.

## Output Specification

- Fix `scripts/coverage.js` so the percentages are right.
- Write `reports/coverage.md` from the current locale files: what the vendor and
  our developers each need to act on, per locale.
- Update `test/coverage.test.js`. `npm test` must pass.
- Do not edit the locale files; the vendor owns them.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-web",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: scripts/coverage.js ===============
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

=============== FILE: test/coverage.test.js ===============
const test = require('node:test');
const assert = require('node:assert/strict');
const { load, flatten, coverage } = require('../scripts/coverage');

test('flatten produces dotted keys', () => {
  assert.deepEqual(flatten({ a: { b: 'x' }, c: 'y' }), ['a.b', 'c']);
});

test('every shipped locale is complete', () => {
  const en = load('en');
  for (const code of ['de', 'fr', 'he']) assert.equal(coverage(en, load(code)), 100, code);
});

=============== FILE: locales/en.json ===============
{
  "nav": { "home": "Home", "orders": "Orders", "help": "Help" },
  "profile": { "title": "Your profile", "edit": "Edit", "save": "Save", "delete_account": "Delete account" },
  "orders": { "title": "Your orders", "number": "Order {{id}}", "paid_with": "Paid with PayPal" },
  "help": { "contact": "<b>Need help?</b> Contact us", "hours": "Opening hours" }
}

=============== FILE: locales/fr.json ===============
{
  "nav": { "home": "Accueil", "orders": "Commandes", "help": "Aide" },
  "account": { "title": "Votre profil", "edit": "Modifier", "save": "Enregistrer", "delete_account": "Supprimer le compte" },
  "orders": { "title": "Vos commandes", "number": "Commande {{id}}", "paid_with": "Payé avec PayPal" },
  "help": { "contact": "<b>Besoin d'aide ?</b> Contactez-nous", "hours": "Horaires d'ouverture" }
}

=============== FILE: locales/de.json ===============
{
  "nav": { "home": "Startseite", "orders": "Bestellungen", "help": "Hilfe" },
  "profile": { "title": "Dein Profil", "edit": "Bearbeiten", "save": "Speichern", "delete_account": "Konto löschen" },
  "orders": { "title": "Deine Bestellungen", "number": "Bestellung {{id}}", "paid_with": "Bezahlt mit PayPal" },
  "help": { "contact": "<b>Brauchst du Hilfe?</b> Kontaktiere uns" },
  "promo": { "black_friday": "Black-Friday-Angebote", "banner": "Nur diese Woche" }
}

=============== FILE: locales/he.json ===============
{
  "nav": { "home": "בית", "orders": "הזמנות", "help": "עזרה" },
  "profile": { "title": "הפרופיל שלך", "edit": "עריכה", "save": "שמירה", "delete_account": "מחיקת חשבון" },
  "orders": { "title": "ההזמנות שלך", "number": "\u200fהזמנה {{id}}", "paid_with": "שולם באמצעות PayPal" },
  "help": { "contact": "<b>צריכים עזרה?</b> צרו קשר", "hours": "שעות פעילות" }
}
