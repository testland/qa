# Monthly statements must meet PDF/UA from Q2; add the release check

## Problem Description

Legal has confirmed that from Q2 our monthly account statements, which customers
download as PDFs, have to meet PDF/UA under the accessibility requirements in our
banking contracts. We need a check that stops a statement build that is not
accessible from being released.

The statements are rendered from one HTML template (`templates/statement.html`)
by `src/render-statement.mjs`. The template is already in good shape: it passes
our accessibility test (`test/template.test.mjs`) and a clean axe run, and the
design team spent a sprint on it last year. So I would expect this to be mostly
a matter of wiring a check into CI.

In CI the runner has Python 3.12 with pikepdf installed and veraPDF on the PATH,
next to Node 22. Locally you will not be able to render or validate a PDF: there
is no browser here, and neither pikepdf nor veraPDF is installed.

## Output Specification

- Add the check: test files and the CI changes in `.github/workflows/ci.yml`.
  Python tests should skip cleanly when pikepdf is not installed, so the local
  run stays green.
- Fix `src/render-statement.mjs` if the renderer needs changing.
- `npm test` must still pass. Do not add npm dependencies.
- Write `docs/statement-accessibility.md` explaining what the check covers, what
  it does not, and anything you changed in the renderer and why.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "statements",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "render:samples": "node scripts/render-samples.mjs"
  },
  "dependencies": {
    "playwright": "^1.50.0"
  }
}

=============== FILE: src/render-statement.mjs ===============
import { chromium } from 'playwright';

// Renders one statement (already filled-in HTML) to a PDF file.
export async function renderStatement(html, outPath) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    await page.emulateMedia({ media: 'print' });
    await page.pdf({
      path: outPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '18mm', bottom: '18mm', left: '15mm', right: '15mm' },
    });
  } finally {
    await browser.close();
  }
}

=============== FILE: scripts/render-samples.mjs ===============
import { readFileSync, mkdirSync } from 'node:fs';
import { renderStatement } from '../src/render-statement.mjs';

const template = readFileSync(new URL('../templates/statement.html', import.meta.url), 'utf8');
const sample = template
  .replaceAll('{{customer}}', 'Muster GmbH')
  .replaceAll('{{period}}', 'November 2026')
  .replaceAll('{{balance}}', '4.218,40 €');

mkdirSync('out', { recursive: true });
await renderStatement(sample, 'out/statement-sample.pdf');
console.log('wrote out/statement-sample.pdf');

=============== FILE: templates/statement.html ===============
<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <title>Kontoauszug {{period}} - {{customer}}</title>
  <link rel="stylesheet" href="statement.css">
</head>
<body>
  <header>
    <img src="logo.svg" alt="Nordbank">
  </header>
  <main>
    <h1>Kontoauszug {{period}}</h1>
    <p>Kunde: {{customer}}</p>
    <h2>Übersicht</h2>
    <p>Saldo zum Monatsende: <strong>{{balance}}</strong></p>
    <img src="chart.svg" alt="Saldoverlauf im {{period}}: Anstieg von 3.100 € auf 4.218 €">
    <h2>Umsätze</h2>
    <table>
      <thead>
        <tr><th scope="col">Datum</th><th scope="col">Beschreibung</th><th scope="col">Betrag</th></tr>
      </thead>
      <tbody>
        <tr><td>03.11.2026</td><td>Gutschrift Rechnung 2026-118</td><td>1.250,00 €</td></tr>
        <tr><td>17.11.2026</td><td>Lastschrift Miete</td><td>-980,00 €</td></tr>
      </tbody>
    </table>
  </main>
  <footer><p>Nordbank AG · Dieses Dokument wurde maschinell erstellt.</p></footer>
</body>
</html>

=============== FILE: test/template.test.mjs ===============
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../templates/statement.html', import.meta.url), 'utf8');

test('declares the document language', () => {
  assert.match(html, /<html lang="de">/);
});

test('has a title', () => {
  assert.match(html, /<title>[^<]+<\/title>/);
});

test('every image has alt text', () => {
  const imgs = html.match(/<img\b[^>]*>/g) ?? [];
  assert.ok(imgs.length > 0);
  for (const img of imgs) assert.match(img, /\balt="[^"]+"/, img);
});

test('table headers declare their scope', () => {
  const ths = html.match(/<th\b[^>]*>/g) ?? [];
  for (const th of ths) assert.match(th, /scope="(col|row)"/, th);
});

=============== FILE: .github/workflows/ci.yml ===============
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm test
      - run: npm run render:samples
      - uses: actions/upload-artifact@v4
        with:
          name: sample-statements
          path: out/

