const test = require('node:test');
const assert = require('node:assert/strict');
const { parseInvoiceId, handler } = require('../../src/get-invoice');

test('accepts a well-formed invoice id', () => {
  assert.equal(parseInvoiceId({ pathParameters: { id: 'INV-004211' } }), 'INV-004211');
});

test('rejects a malformed id with 400', async () => {
  const res = await handler({ pathParameters: { id: '4211' } });
  assert.equal(res.statusCode, 400);
});
