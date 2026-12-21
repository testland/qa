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
