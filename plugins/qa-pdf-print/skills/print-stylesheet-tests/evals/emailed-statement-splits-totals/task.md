# Monthly statement email attachment splits the totals; print tests are green

## Problem Description

Since the October template change, customers with long statements get a PDF
attached to their monthly statement email in which the totals block is split
across two pages: "Opening balance" and "Total credits" at the bottom of one
page, "Total debits" and "Closing balance" at the top of the next. Two customers
read the first half as their final balance and complained.

Printing the same statement from the browser looks fine, and our print test
suite in `tests/print/` (Playwright, run on every PR) is green. Print regressions
normally go there.

The template and the print stylesheet are shared: the web app serves them at
`/statements/:id/print`, and `services/mailer/` builds the email attachment from
the same files. Test fixtures `stmt-short` (one page) and `stmt-long` (several
pages) exist for both.

## Output Specification

- Fix the shared print stylesheet so the totals block is never split.
- Add a regression test that would have caught this complaint, and say in
  ANSWER.md where it lives, how it runs in CI, and why the existing suite missed
  the bug.

## Input Files

Extract the following files before beginning.

=============== FILE: styles/statement-print.css ===============
@page {
  size: A4;
  margin: 18mm 16mm 22mm;
  @bottom-right { content: "Page " counter(page) " of " counter(pages); }
}

@media print {
  .app-nav, .toolbar { display: none; }
  body { font-family: 'Source Sans 3', sans-serif; font-size: 10.5pt; }
  table.transactions tr { break-inside: avoid; }
  .totals { border-top: 1px solid #000; padding-top: 4mm; }
}

=============== FILE: services/mailer/render_statement.py ===============
from pathlib import Path

from weasyprint import CSS, HTML

from services.mailer.templates import render_template

STYLES = Path(__file__).resolve().parents[2] / "styles" / "statement-print.css"


def statement_pdf(statement_id: str) -> bytes:
    html = render_template("statement.html", statement_id=statement_id)
    return HTML(string=html, base_url=str(STYLES.parent)).write_pdf(
        stylesheets=[CSS(filename=str(STYLES))]
    )

=============== FILE: services/mailer/requirements.txt ===============
weasyprint==66.0
jinja2==3.1.4

=============== FILE: tests/print/statement-print.spec.ts ===============
import { test, expect } from '@playwright/test';

test('screen chrome is hidden when printing', async ({ page }) => {
  await page.goto('/statements/stmt-long/print');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.app-nav')).toBeHidden();
  await expect(page.locator('.toolbar')).toBeHidden();
});

test('short statement prints on one page', async ({ page }) => {
  await page.goto('/statements/stmt-short/print');
  const pdf = await page.pdf({ preferCSSPageSize: true });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages).toBe(1);
});

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [pull_request]

jobs:
  web:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test tests/print
  mailer:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r services/mailer/requirements.txt pytest
      - run: python -m pytest services/mailer -q
