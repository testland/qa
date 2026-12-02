const { billingDay } = require('../src/billing');

test('an invoice issued 23:30 UTC on 30 Nov is billed in November', () => {
  expect(billingDay('2026-11-30T23:30:00Z')).toBe('2026-11-30');
});
