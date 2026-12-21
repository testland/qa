import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildYoga } from '../src/yoga.js';
import { carrierClient } from '../src/carrier.js';

const shipments = () => new Map([
  ['s1', { id: 's1', trackingCode: 'PH-7781', dispatched: true }],
]);

async function gql(yoga, query) {
  const res = await yoga.fetch('http://yoga/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  return res.json();
}

test('carrier outage is reported to the client', async () => {
  const carrier = carrierClient({ fetchImpl: async () => new Response('', { status: 503 }) });
  const body = await gql(buildYoga({ carrier, shipments: shipments() }),
    '{ shipment(id: "s1") { id tracking { status } } }');

  assert.equal(body.data.shipment.tracking, null);
  assert.match(body.errors[0].message, /carrier API 503/);
  assert.equal(body.errors[0].extensions.code, 'INTERNAL_SERVER_ERROR');
});

test('cancelling a dispatched shipment is refused', async () => {
  const body = await gql(buildYoga({ carrier: carrierClient(), shipments: shipments() }),
    'mutation { cancelShipment(id: "s1") { id } }');

  assert.equal(body.errors[0].extensions.code, 'ALREADY_DISPATCHED');
});
