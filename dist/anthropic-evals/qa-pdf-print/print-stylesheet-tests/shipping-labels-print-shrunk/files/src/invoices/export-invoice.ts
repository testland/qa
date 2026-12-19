import { readFileSync } from 'node:fs';
import { renderPdf } from '../pdf/render-pdf';

export function exportInvoice(bodyHtml: string): Promise<Buffer> {
  const css = readFileSync('styles/invoice.css', 'utf8');
  return renderPdf(`<!doctype html><style>${css}</style>${bodyHtml}`);
}
