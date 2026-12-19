# Shipping labels come out shrunk onto a Letter page

## Problem Description

Warehouse staff print shipping labels from the PDF our label service returns. Two
carriers, two label stocks: Ridgeline uses 4 × 6 in labels and Nordpost uses
100 × 150 mm. Each carrier has its own stylesheet that sets its label size.

Last sprint we moved label generation onto the shared `renderPdf()` helper that
invoices use (before that, the label service had its own copy of the Playwright
code). Since then the thermal printers receive a Letter-size page with the label
shrunk into it, and the printer either scales it again or feeds three blank
labels.

There is a Playwright spec for labels, but it only checks that the label renders
on screen.

## Output Specification

- Fix label PDF output in `src/pdf/render-pdf.ts` and/or
  `src/labels/export-label.ts` without changing what invoices get.
- Extend `tests/labels.spec.ts` so that a wrong page size, and a label that spills
  onto a second page, fail the suite for both carriers. `pdf-lib` is already a
  dev dependency if you need to read the PDF.
- Explain the cause in ANSWER.md.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "label-service",
  "version": "2.3.0",
  "private": true,
  "scripts": {
    "test": "playwright test"
  },
  "dependencies": {
    "playwright": "1.57.0"
  },
  "devDependencies": {
    "@playwright/test": "1.57.0",
    "pdf-lib": "1.17.1"
  }
}

=============== FILE: src/pdf/render-pdf.ts ===============
import { chromium } from 'playwright';

// Shared by invoices and shipping labels.
export async function renderPdf(html: string): Promise<Buffer> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    return await page.pdf({ format: 'Letter', printBackground: true });
  } finally {
    await browser.close();
  }
}

=============== FILE: src/labels/export-label.ts ===============
import { readFileSync } from 'node:fs';
import { renderPdf } from '../pdf/render-pdf';

const STYLESHEETS = {
  ridgeline: 'styles/label-ridgeline.css',
  nordpost: 'styles/label-nordpost.css',
} as const;

export type Carrier = keyof typeof STYLESHEETS;
export interface Shipment { tracking: string; name: string; address: string[] }

export function labelHtml(carrier: Carrier, s: Shipment): string {
  const css = readFileSync(STYLESHEETS[carrier], 'utf8');
  return `<!doctype html><style>${css}</style>
    <div class="label">
      <p class="to">${s.name}<br>${s.address.join('<br>')}</p>
      <div class="barcode" data-code="${s.tracking}"></div>
      <p class="tracking">${s.tracking}</p>
    </div>`;
}

export function exportLabel(carrier: Carrier, s: Shipment): Promise<Buffer> {
  return renderPdf(labelHtml(carrier, s));
}

=============== FILE: src/invoices/export-invoice.ts ===============
import { readFileSync } from 'node:fs';
import { renderPdf } from '../pdf/render-pdf';

export function exportInvoice(bodyHtml: string): Promise<Buffer> {
  const css = readFileSync('styles/invoice.css', 'utf8');
  return renderPdf(`<!doctype html><style>${css}</style>${bodyHtml}`);
}

=============== FILE: styles/label-ridgeline.css ===============
@page { size: 4in 6in; margin: 0; }
body { margin: 0; font-family: 'Inter', sans-serif; }
.label { width: 4in; height: 6in; box-sizing: border-box; padding: 0.15in; }
.to { font-size: 13pt; line-height: 1.25; }
.barcode { height: 1.6in; background: #000; }

=============== FILE: styles/label-nordpost.css ===============
@page { size: 100mm 150mm; margin: 0; }
body { margin: 0; font-family: 'Inter', sans-serif; }
.label { width: 100mm; height: 150mm; box-sizing: border-box; padding: 4mm; }
.to { font-size: 12pt; line-height: 1.25; }
.barcode { height: 40mm; background: #000; }

=============== FILE: styles/invoice.css ===============
body { font-family: 'Inter', sans-serif; font-size: 10pt; margin: 0.5in; }
table { width: 100%; border-collapse: collapse; }

=============== FILE: tests/labels.spec.ts ===============
import { test, expect } from '@playwright/test';
import { labelHtml } from '../src/labels/export-label';

const shipment = {
  tracking: '1RG 4471 0093 2215',
  name: 'Receiving Dept, Harbor Supply Co.',
  address: ['18 Quarry Lane', 'Unit 4', 'Portsmouth NH 03801'],
};

test('ridgeline label renders the tracking number', async ({ page }) => {
  await page.setContent(labelHtml('ridgeline', shipment));
  await expect(page.locator('.tracking')).toHaveText('1RG 4471 0093 2215');
});
