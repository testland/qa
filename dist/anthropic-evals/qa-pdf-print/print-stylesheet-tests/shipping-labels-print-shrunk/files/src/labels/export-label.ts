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
