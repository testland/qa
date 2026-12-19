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
