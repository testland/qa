const INVOICE_ID = /^INV-\d{6}$/;

function parseInvoiceId(event) {
  const id = event?.pathParameters?.id;
  return INVOICE_ID.test(id ?? '') ? id : null;
}

exports.parseInvoiceId = parseInvoiceId;
exports.handler = async (event) => {
  const id = parseInvoiceId(event);
  if (!id) return { statusCode: 400, body: JSON.stringify({ error: 'bad invoice id' }) };
  return { statusCode: 200, body: JSON.stringify({ id }) };
};
