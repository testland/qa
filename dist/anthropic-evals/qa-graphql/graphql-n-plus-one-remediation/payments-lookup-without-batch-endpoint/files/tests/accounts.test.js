import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

const accounts = Array.from({ length: 3 }, (_, i) => ({
  id: `a${i}`, name: `Account ${i}`, plan: 'team', paymentMethodId: i === 2 ? null : `pm_${i}`,
}));

test('accounts list shows the card on file', async () => {
  const ctx = {
    db: { accounts: { page: async () => accounts } },
    payments: {
      getPaymentMethod: async (id) => ({ id, brand: 'visa', last4: '4242', expMonth: 1, expYear: 2028 }),
    },
  };
  const res = await buildServer().executeOperation(
    { query: '{ accounts { id paymentMethod { last4 } } }' },
    { contextValue: ctx },
  );
  const rows = res.body.singleResult.data.accounts;
  assert.deepEqual(rows.map((a) => a.paymentMethod?.last4 ?? null), ['4242', '4242', null]);
});
