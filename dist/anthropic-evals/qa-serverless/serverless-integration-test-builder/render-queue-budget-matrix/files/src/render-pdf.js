const { renderInvoice } = require('./pdf');
const { putObject } = require('./storage');

// Renders each invoice in the batch (about 15-20 s per invoice at p95).
// Any failure throws, so SQS redelivers the whole batch.
exports.handler = async (event) => {
  for (const record of event.Records) {
    const { invoiceId } = JSON.parse(record.body);
    await putObject(`pdf/${invoiceId}.pdf`, await renderInvoice(invoiceId));
  }
};
