# Billing admin list takes 4-6 seconds per page

## Problem Description

The billing admin "Accounts" screen loads 100 accounts per page and takes 4 to
6 seconds. The trace is clear: one SQL query for the accounts, then 100
`GET /v2/payment-methods/{id}` calls to the payments service, one per
account, each 150-250 ms over the cross-region link, with the HTTP agent
capped at 4 sockets so they queue. On busy mornings some of them also hit the
payments rate limit.

Please fix it. Support uses this screen all day, so I'd like something merged
this week, and a test that fails if the per-account calls come back.

The payments service is owned by the payments platform team; their API
reference excerpt is in `docs/payments-api.md`. We only consume it.

## Output Specification

1. Make whatever change in `src/` you think is right for this week.
2. Add `tests/accounts-payment.test.js` with the regression test.
3. Write `docs/billing-list-latency.md` for the team: what was wrong, what
   this change does and does not fix, and anything that needs someone else.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "billing-admin-graph",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "@apollo/server": "^4.11.3",
    "dataloader": "^2.2.2",
    "graphql": "^16.9.0"
  }
}

=============== FILE: docs/payments-api.md ===============
# Payments platform API v2 - consumer reference (excerpt)

Base URL: `PAYMENTS_URL`. All endpoints need a service token.

| Method | Path | Returns |
|---|---|---|
| GET | `/v2/payment-methods/{id}` | one payment method, 404 if unknown |
| POST | `/v2/payment-methods` | creates a payment method |
| DELETE | `/v2/payment-methods/{id}` | removes a payment method |
| GET | `/v2/customers/{customerId}/payment-methods` | all methods of one customer |

Rate limit: 50 requests per second per consuming service.
Changes to this API go through the payments platform roadmap.

=============== FILE: src/clients/payments.js ===============
const BASE = process.env.PAYMENTS_URL;

export function paymentsClient({ token, fetchImpl = fetch }) {
  return {
    async getPaymentMethod(id) {
      const res = await fetchImpl(`${BASE}/v2/payment-methods/${id}`, {
        headers: { authorization: `Bearer ${token}` },
      });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`payments ${res.status}`);
      return res.json(); // { id, brand, last4, expMonth, expYear }
    },
  };
}

=============== FILE: src/schema.js ===============
export const typeDefs = `#graphql
  type PaymentMethod { id: ID!  brand: String!  last4: String!  expMonth: Int!  expYear: Int! }
  type Account {
    id: ID!
    name: String!
    plan: String!
    paymentMethod: PaymentMethod
  }
  type Query { accounts(page: Int = 1): [Account!]! }
`;

export const resolvers = {
  Query: {
    accounts: (_p, { page }, ctx) => ctx.db.accounts.page(page, 100),
  },
  Account: {
    paymentMethod: (account, _a, ctx) =>
      account.paymentMethodId ? ctx.payments.getPaymentMethod(account.paymentMethodId) : null,
  },
};

=============== FILE: src/server.js ===============
import { ApolloServer } from '@apollo/server';
import { typeDefs, resolvers } from './schema.js';
import { paymentsClient } from './clients/payments.js';
import { db } from './db.js';

export function buildServer() {
  return new ApolloServer({ typeDefs, resolvers });
}

export async function contextFor({ req }) {
  return {
    db,
    payments: paymentsClient({ token: process.env.PAYMENTS_TOKEN }),
    staffId: req.headers['x-staff-id'],
  };
}

=============== FILE: tests/accounts.test.js ===============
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
