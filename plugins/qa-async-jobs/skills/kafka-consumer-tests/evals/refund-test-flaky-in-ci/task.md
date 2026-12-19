# Refund consumer test fails in CI about half the time

## Problem Description

`test/refund-issued.test.js` was added last week. In CI it fails roughly every
other run with:

```
expect(received).toEqual(expected)
- Expected  ["r-1"]
+ Received  []
```

It passes every time when I run it on its own (`npx jest test/refund-issued.test.js`).
I tried raising the sleep from 1000 to 5000 ms and it still failed. Since then the
order test has also failed twice, which it never did before.

Make the Kafka tests reliable. Don't just make the waits longer.

## Output Specification

Change whatever is needed under `test/` (and `src/` only if the tests need it). The
production consumers must keep consuming as the `billing` group in production.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "billing-events",
  "version": "0.9.0",
  "private": true,
  "scripts": {
    "test": "jest"
  },
  "dependencies": {
    "kafkajs": "^2.2.4"
  },
  "devDependencies": {
    "@testcontainers/kafka": "^11.5.1",
    "jest": "^30.0.5"
  }
}

=============== FILE: jest.config.js ===============
module.exports = {
  globalSetup: './test/global-setup.js',
  globalTeardown: './test/global-teardown.js',
  testTimeout: 60000,
};

=============== FILE: test/global-setup.js ===============
const { KafkaContainer } = require('@testcontainers/kafka');

module.exports = async () => {
  const container = await new KafkaContainer('confluentinc/cp-kafka:7.6.1').start();
  globalThis.__KAFKA__ = container;
  process.env.KAFKA_BROKERS = `${container.getHost()}:${container.getMappedPort(9093)}`;
};

=============== FILE: test/global-teardown.js ===============
module.exports = async () => {
  await globalThis.__KAFKA__.stop();
};

=============== FILE: test/helpers.js ===============
const { Kafka, logLevel } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'billing-tests',
  brokers: [process.env.KAFKA_BROKERS],
  logLevel: logLevel.NOTHING,
});

const GROUP_ID = 'billing-tests';

async function produce(topic, payload) {
  const producer = kafka.producer();
  await producer.connect();
  await producer.send({ topic, messages: [{ value: JSON.stringify(payload) }] });
  await producer.disconnect();
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = { kafka, GROUP_ID, produce, sleep };

=============== FILE: src/consumers.js ===============
const GROUP_ID = process.env.KAFKA_GROUP_ID ?? 'billing';

async function startConsumer(kafka, { topic, handle, groupId = GROUP_ID }) {
  const consumer = kafka.consumer({ groupId });
  await consumer.connect();
  await consumer.subscribe({ topic, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ message }) => handle(JSON.parse(message.value.toString())),
  });
  return consumer;
}

module.exports = { startConsumer };

=============== FILE: test/order-created.test.js ===============
const { kafka, GROUP_ID, produce, sleep } = require('./helpers');
const { startConsumer } = require('../src/consumers');

test('order-created events open an invoice', async () => {
  const opened = [];
  const consumer = await startConsumer(kafka, {
    groupId: GROUP_ID,
    topic: 'orders.created',
    handle: (event) => opened.push(event.orderId),
  });

  await produce('orders.created', { orderId: 'o-1', totalMinor: 1200 });
  await sleep(1000);

  expect(opened).toEqual(['o-1']);
  await consumer.disconnect();
});

=============== FILE: test/refund-issued.test.js ===============
const { kafka, GROUP_ID, produce, sleep } = require('./helpers');
const { startConsumer } = require('../src/consumers');

test('refund-issued events credit the invoice', async () => {
  const credited = [];
  const consumer = await startConsumer(kafka, {
    groupId: GROUP_ID,
    topic: 'refunds.issued',
    handle: (event) => credited.push(event.refundId),
  });

  await produce('refunds.issued', { refundId: 'r-1', orderId: 'o-1', amountMinor: 300 });
  await sleep(1000);

  expect(credited).toEqual(['r-1']);
  await consumer.disconnect();
});
