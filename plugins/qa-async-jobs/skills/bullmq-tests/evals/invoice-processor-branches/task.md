# Cover the remaining branches of the invoice PDF worker

## Problem Description

The invoice PDF worker (`src/invoice-worker.js`) has exactly one test, for the
happy path. It needs the Redis service container in CI, and it timed out twice
last week waiting for the job to finish.

Everything else the worker does is untested, and finance is about to add credit
notes to it, so more branches are coming. The cases I need covered now:

- a void invoice is skipped and nothing is rendered;
- an invoice that already has a PDF is skipped, unless the job asks to regenerate it;
- `regenerate: true` re-renders and stores the new URL;
- an invoice id that doesn't exist fails the job, and that failure must not be retried;
- a PDF service error fails the job so it gets retried (the producer sets attempts),
  without storing anything or sending mail;
- an invoice with no customer email is rendered and stored but no mail goes out.

## Output Specification

Add the tests under `test/`. You may restructure `src/invoice-worker.js` if that
helps, but the worker's runtime behaviour must not change: same queue name, same
concurrency, same return values and the same errors. Keep the existing happy-path
test.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "billing-workers",
  "version": "3.2.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run"
  },
  "dependencies": {
    "bullmq": "^5.56.0",
    "pg": "^8.16.0"
  },
  "devDependencies": {
    "vitest": "^3.2.4"
  }
}

=============== FILE: src/redis.js ===============
export const connection = {
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
  maxRetriesPerRequest: null,
};

=============== FILE: src/invoice-worker.js ===============
import { Worker, UnrecoverableError } from 'bullmq';
import { connection } from './redis.js';
import * as invoices from './invoices.js';
import * as pdf from './pdf-client.js';
import * as mailer from './mailer.js';

export const invoiceWorker = new Worker(
  'invoice-pdf',
  async (job) => {
    const invoice = await invoices.findById(job.data.invoiceId);
    if (!invoice) {
      throw new UnrecoverableError(`invoice ${job.data.invoiceId} not found`);
    }
    if (invoice.status === 'void') {
      return { skipped: 'void' };
    }
    if (invoice.pdfUrl && !job.data.regenerate) {
      return { skipped: 'already-rendered', pdfUrl: invoice.pdfUrl };
    }
    // pdf.render throws PdfServiceError on a 5xx; BullMQ retries it (attempts are set by the producer)
    const pdfUrl = await pdf.render(invoice);
    await invoices.update(invoice.id, { pdfUrl });
    if (invoice.customerEmail) {
      await mailer.sendInvoice(invoice.customerEmail, pdfUrl);
    }
    return { pdfUrl };
  },
  { connection, concurrency: 4 },
);

=============== FILE: src/invoices.js ===============
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function findById(id) {
  const { rows } = await pool.query('select * from invoices where id = $1', [id]);
  return rows[0] ?? null;
}

export async function update(id, fields) {
  await pool.query('update invoices set pdf_url = $2 where id = $1', [id, fields.pdfUrl]);
}

=============== FILE: src/pdf-client.js ===============
export class PdfServiceError extends Error {}

export async function render(invoice) {
  const res = await fetch(`${process.env.PDF_SERVICE_URL}/render`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(invoice),
  });
  if (!res.ok) throw new PdfServiceError(`pdf service returned ${res.status}`);
  return (await res.json()).url;
}

=============== FILE: src/mailer.js ===============
export async function sendInvoice(to, pdfUrl) {
  const res = await fetch(`${process.env.MAIL_API_URL}/send`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ to, template: 'invoice', vars: { pdfUrl } }),
  });
  if (!res.ok) throw new Error(`mail api returned ${res.status}`);
}

=============== FILE: test/invoice-worker.test.js ===============
import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from 'vitest';
import { Queue, QueueEvents } from 'bullmq';
import { connection } from '../src/redis.js';

vi.mock('../src/invoices.js', () => ({ findById: vi.fn(), update: vi.fn() }));
vi.mock('../src/pdf-client.js', () => ({ render: vi.fn(), PdfServiceError: class extends Error {} }));
vi.mock('../src/mailer.js', () => ({ sendInvoice: vi.fn() }));

const invoices = await import('../src/invoices.js');
const pdf = await import('../src/pdf-client.js');
const mailer = await import('../src/mailer.js');
const { invoiceWorker } = await import('../src/invoice-worker.js');

describe('invoice worker', () => {
  let queue;
  let events;

  beforeEach(async () => {
    queue = new Queue('invoice-pdf', { connection });
    events = new QueueEvents('invoice-pdf', { connection });
    await events.waitUntilReady();
    await queue.obliterate({ force: true });
  });

  afterEach(async () => {
    await events.close();
    await queue.close();
  });

  afterAll(async () => {
    await invoiceWorker.close();
  });

  it('renders, stores and emails a new invoice', async () => {
    invoices.findById.mockResolvedValue({ id: 'inv_1', status: 'open', customerEmail: 'billing@example.test' });
    pdf.render.mockResolvedValue('https://files.example.test/inv_1.pdf');

    const job = await queue.add('render', { invoiceId: 'inv_1' });
    const result = await job.waitUntilFinished(events, 10_000);

    expect(result).toEqual({ pdfUrl: 'https://files.example.test/inv_1.pdf' });
    expect(invoices.update).toHaveBeenCalledWith('inv_1', { pdfUrl: 'https://files.example.test/inv_1.pdf' });
    expect(mailer.sendInvoice).toHaveBeenCalledWith('billing@example.test', 'https://files.example.test/inv_1.pdf');
  });
});
