# Print test says the totals never split; customers say they do

## Problem Description

Since the statement redesign, customers who print long statements from the
browser get the totals block split across two pages, and account sections that
start halfway down a page. We have a test for exactly this,
`tests/print/statement-breaks.spec.ts`, and it passes.

The printable statement is served by the app at `/statements/:id/print`. The test
server has two fixtures: `stmt-short` (always fit on one page) and `stmt-long`
(three accounts, two pages before the redesign). Customers print on A4.

## Output Specification

- Fix `styles/statement-print.css` so the totals block is never split and every
  `section.account` after the first starts on a new page.
- Rewrite `tests/print/statement-breaks.spec.ts` so it fails on today's
  stylesheet and passes on the fixed one. `pdfjs-dist` is already installed if
  you need to read a PDF.
- In ANSWER.md, explain why the old test passed.

## Input Files

Extract the following files before beginning.

=============== FILE: playwright.config.ts ===============
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://localhost:4100' },
  webServer: { command: 'npm run serve:fixtures', port: 4100, reuseExistingServer: true },
});

=============== FILE: styles/statement-print.css ===============
@page { size: A4; margin: 18mm 16mm; }

@media print {
  .app-nav, .toolbar, .chat-widget { display: none; }
  body { font-size: 10.5pt; }
  section.account h2 { margin-top: 8mm; }
  table.transactions tr { break-inside: avoid; }
  .totals { border-top: 1px solid #000; padding-top: 4mm; }
}

=============== FILE: templates/statement.html ===============
<main class="statement">
  <header class="statement-head">…customer, period…</header>
  {{#each accounts}}
  <section class="account">
    <h2>{{name}} · {{number}}</h2>
    <table class="transactions">…one row per transaction…</table>
  </section>
  {{/each}}
  <div class="totals">
    <p>Opening balance <span>{{opening}}</span></p>
    <p>Total credits <span>{{credits}}</span></p>
    <p>Total debits <span>{{debits}}</span></p>
    <p>Closing balance <span>{{closing}}</span></p>
  </div>
</main>

=============== FILE: tests/print/statement-breaks.spec.ts ===============
import { test, expect } from '@playwright/test';

// A4 height at 96 CSS px per inch.
const PAGE_HEIGHT_PX = 1123;
const pageOf = (y: number) => Math.floor(y / PAGE_HEIGHT_PX);

test.describe('statement print breaks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/statements/stmt-long/print');
    await page.emulateMedia({ media: 'print' });
  });

  test('totals block stays on one page', async ({ page }) => {
    const box = await page.locator('.totals').boundingBox();
    expect(box).not.toBeNull();
    expect(pageOf(box!.y)).toBe(pageOf(box!.y + box!.height));
  });

  test('each account section starts lower than the previous page', async ({ page }) => {
    const tops = await page.locator('section.account').evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().top + window.scrollY),
    );
    for (let i = 1; i < tops.length; i++) {
      expect(pageOf(tops[i])).toBeGreaterThanOrEqual(pageOf(tops[i - 1]));
    }
  });

  test('screen chrome is hidden when printing', async ({ page }) => {
    await expect(page.locator('.app-nav')).toBeHidden();
    await expect(page.locator('.toolbar')).toBeHidden();
  });
});
