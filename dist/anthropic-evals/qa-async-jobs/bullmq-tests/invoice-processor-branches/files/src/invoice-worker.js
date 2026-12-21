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
