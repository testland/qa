# Error tests after the move from Apollo Server

## Problem Description

Last sprint we moved the shipments API from Apollo Server to GraphQL Yoga. I
ported `tests/errors.test.js` mechanically - swapped `executeOperation` for
`yoga.fetch` - and left the assertions as they were. I have not checked
whether they still describe what a client of the new service gets back, and
the release notes for the mobile app are being written against these tests.

The two behaviours that matter:

- **Carrier outage** on `shipment(id)`: the mobile app shows a generic
  "Tracking is unavailable, try again" banner for any carrier failure.
  Security's rule for this API is that nothing about our internal hosts or
  upstream status codes ever reaches a client.
- **Cancelling a dispatched shipment**: the app shows our own message text to
  the user and branches on the `ALREADY_DISPATCHED` code.

## Output Specification

Rework `tests/errors.test.js` so that it pins down exactly what a client of
the Yoga service receives in both cases. Change `src/` only if the service
breaks one of the two requirements above, and explain any change.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "shipments-graph",
  "private": true,
  "type": "module",
  "scripts": { "test": "node --test tests/" },
  "dependencies": {
    "graphql": "^16.9.0",
    "graphql-yoga": "^6.2.0"
  }
}

=============== FILE: src/carrier.js ===============
const HOST = 'api.parcelhub.internal';

export function carrierClient({ fetchImpl = fetch } = {}) {
  return {
    async track(trackingCode) {
      const res = await fetchImpl(`https://${HOST}/v3/track/${trackingCode}`);
      if (!res.ok) {
        throw new Error(`carrier API ${res.status} from ${HOST} for ${trackingCode}`);
      }
      return res.json(); // { status, eta }
    },
  };
}

=============== FILE: src/yoga.js ===============
import { createYoga, createSchema } from 'graphql-yoga';
import { GraphQLError } from 'graphql';

const typeDefs = /* GraphQL */ `
  type Tracking { status: String!  eta: String }
  type Shipment { id: ID!  trackingCode: String!  tracking: Tracking }
  type Query { shipment(id: ID!): Shipment }
  type Mutation { cancelShipment(id: ID!): Shipment! }
`;

export function buildYoga({ carrier, shipments }) {
  const resolvers = {
    Query: { shipment: (_p, { id }) => shipments.get(id) ?? null },
    Shipment: { tracking: (s) => carrier.track(s.trackingCode) },
    Mutation: {
      cancelShipment: (_p, { id }) => {
        const s = shipments.get(id);
        if (s.dispatched) {
          throw new GraphQLError('This shipment is already with the carrier and cannot be cancelled.', {
            extensions: { code: 'ALREADY_DISPATCHED' },
          });
        }
        shipments.delete(id);
        return s;
      },
    },
  };
  return createYoga({ schema: createSchema({ typeDefs, resolvers }) });
}

=============== FILE: tests/errors.test.js ===============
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
