# Notification settings shipped in English to Spanish and German users while the report said 100%

## Problem Description

Support ticket LOC-311: Spanish and German customers see the notification
settings page in English. The page went live in September. The monthly
translation coverage report (`scripts/coverage-report.js`, last output in
`reports/i18n-coverage-2026-11.md`) has said 100% for every language every month
since then.

Our localization manager reads the per-language percentages in that report and
nothing else. She wants a report whose numbers would have told her about this
page in September, not a report she has to read between the lines of.

The web app is React with react-i18next; the production build output is
committed under `dist/` for the CDN deploy.

## Output Specification

- Change `scripts/coverage-report.js` so its numbers reflect this kind of gap.
- Before you fix the page, run your new report on the tree as it is and save the
  output as `reports/i18n-coverage-before-fix.md`.
- Then fix `src/pages/NotificationSettings.jsx` and the locale files.
- Add tests in `test/coverage-report.test.js`. `npm test` must pass.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shop-web",
  "private": true,
  "scripts": {
    "test": "node --test",
    "i18n:report": "node scripts/coverage-report.js"
  }
}

=============== FILE: scripts/coverage-report.js ===============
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

=============== FILE: test/coverage-report.test.js ===============
const test = require('node:test');
const assert = require('node:assert/strict');
const { flatten, report } = require('../scripts/coverage-report');

test('flatten produces dotted keys', () => {
  assert.deepEqual(flatten({ a: { b: 'x', c: 'y' } }), ['a.b', 'a.c']);
});

test('every locale is fully covered', () => {
  for (const row of report()) assert.equal(row.pct, 100, row.locale);
});

=============== FILE: locales/en.json ===============
{
  "settings": { "title": "Settings", "save": "Save changes" },
  "notifications": { "title": "Notifications", "intro": "Choose how we keep you posted." },
  "profile": { "title": "Your profile", "name": "Name", "email": "Email address" }
}

=============== FILE: locales/es.json ===============
{
  "settings": { "title": "Ajustes", "save": "Guardar cambios" },
  "notifications": { "title": "Notificaciones", "intro": "Elige cómo te mantenemos al día." },
  "profile": { "title": "Tu perfil", "name": "Nombre", "email": "Correo electrónico" }
}

=============== FILE: locales/de.json ===============
{
  "settings": { "title": "Einstellungen", "save": "Änderungen speichern" },
  "notifications": { "title": "Benachrichtigungen", "intro": "Wähle, wie wir dich informieren." },
  "profile": { "title": "Dein Profil", "name": "Name", "email": "E-Mail-Adresse" }
}

=============== FILE: src/pages/Profile.jsx ===============
import { useTranslation } from 'react-i18next';

export function Profile({ user }) {
  const { t } = useTranslation();
  return (
    <form className="profile-form" data-testid="profile">
      <h1>{t('profile.title')}</h1>
      <label htmlFor="name">{t('profile.name')}</label>
      <input id="name" defaultValue={user.name} />
      <label htmlFor="email">{t('profile.email')}</label>
      <input id="email" type="email" defaultValue={user.email} />
      <button type="submit">{t('settings.save')}</button>
    </form>
  );
}

=============== FILE: src/pages/NotificationSettings.jsx ===============
import { useTranslation } from 'react-i18next';

export function NotificationSettings({ prefs, onToggle }) {
  const { t } = useTranslation();
  return (
    <section className="notification-settings" data-testid="notification-settings">
      <h1>{t('notifications.title')}</h1>
      <p>{t('notifications.intro')}</p>
      <label>
        <input type="checkbox" checked={prefs.shipping} onChange={() => onToggle('shipping')} />
        Email me when an order ships
      </label>
      <label>
        <input type="checkbox" checked={prefs.sms} onChange={() => onToggle('sms')} />
        Text me delivery updates
      </label>
      <label>
        <input type="checkbox" checked={prefs.deals} onChange={() => onToggle('deals')} />
        Weekly deals
      </label>
      <button type="submit">{t('settings.save')}</button>
    </section>
  );
}

=============== FILE: dist/assets/index-8c1f2a.js ===============
import{jsx as e,jsxs as s}from"react/jsx-runtime";function n({prefs:t,onToggle:o}){return s("section",{className:"notification-settings","data-testid":"notification-settings",children:[s("label",{children:[e("input",{type:"checkbox",checked:t.shipping,onChange:()=>o("shipping")}),"Email me when an order ships"]}),s("label",{children:[e("input",{type:"checkbox",checked:t.sms,onChange:()=>o("sms")}),"Text me delivery updates"]}),s("label",{children:[e("input",{type:"checkbox",checked:t.deals,onChange:()=>o("deals")}),"Weekly deals"]}),e("p",{children:"Something went wrong. Please try again."})]})}export{n as NotificationSettings};

=============== FILE: reports/i18n-coverage-2026-11.md ===============
| Locale | Coverage | Missing |
|---|---:|---:|
| en | 100% | 0 |
| de | 100% | 0 |
| es | 100% | 0 |
