const { topInvoices } = require('../src/report');

test('monthly report lists invoices by amount, largest first', () => {
  const rows = [{ id: 'a', amount: 40 }, { id: 'b', amount: 90 }, { id: 'c', amount: 65 }];
  expect(topInvoices(rows, 2).map((r) => r.id)).toEqual(['b', 'c']);
  expect(rows[0].id).toBe('a');
});
