import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildYoga } from '../src/yoga.js';

async function gql(yoga, query, variables) {
  const res = await yoga.fetch('http://yoga/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

test('stock query returns the on-hand count', async () => {
  const body = await gql(buildYoga(), '{ stock(sku: "SKU-100") }');
  assert.deepEqual(body, { data: { stock: 12 } });
});

test('adjustStock applies the delta', async () => {
  const yoga = buildYoga();
  const body = await gql(
    yoga,
    'mutation ($sku: String!, $d: Int!) { adjustStock(sku: $sku, delta: $d) { onHand } }',
    { sku: 'SKU-100', d: -3 },
  );
  assert.equal(body.data.adjustStock.onHand, 9);
});
