# Rejected transfer still leaves a debit in the ledger topic

## Problem Description

The transfer processor reads `transfers.requested` and writes a debit and a credit to
`ledger.entries` inside one Kafka transaction, together with the consumed offset. If
validation rejects the transfer (frozen account), the transaction is aborted.

The test for that case fails: the debit for `t-2` shows up when we read
`ledger.entries`. So either our abort is broken or KafkaJS transactions don't work
the way we think. Fix the processor so a rejected transfer leaves no ledger entry.

For context: the only reader of `ledger.entries` in production is the balances
service, which uses a plain KafkaJS consumer with default settings.

## Output Specification

Make the frozen-account test pass for the right reason. Change `src/` and/or
`test/` as needed, and explain in your answer what was actually wrong.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "transfers",
  "version": "1.3.0",
  "private": true,
  "scripts": {
    "test": "jest --runInBand"
  },
  "dependencies": {
    "kafkajs": "^2.2.4"
  },
  "devDependencies": {
    "@testcontainers/kafka": "^11.5.1",
    "jest": "^30.0.5"
  }
}

=============== FILE: src/transfer-processor.js ===============
class FrozenAccount extends Error {}

async function startTransferProcessor(kafka, { groupId = 'transfer-processor', validate }) {
  const consumer = kafka.consumer({ groupId });
  const producer = kafka.producer({
    transactionalId: `transfer-processor-${groupId}`,
    idempotent: true,
    maxInFlightRequests: 1,
  });
  await Promise.all([consumer.connect(), producer.connect()]);
  await consumer.subscribe({ topic: 'transfers.requested', fromBeginning: true });

  await consumer.run({
    autoCommit: false,
    eachMessage: async ({ topic, partition, message }) => {
      const t = JSON.parse(message.value.toString());
      const next = [{ topic, partitions: [{ partition, offset: (Number(message.offset) + 1).toString() }] }];
      const tx = await producer.transaction();
      try {
        await tx.send({
          topic: 'ledger.entries',
          messages: [{ key: t.id, value: JSON.stringify({ transferId: t.id, account: t.from, amountMinor: -t.amountMinor }) }],
        });
        await validate(t); // throws FrozenAccount
        await tx.send({
          topic: 'ledger.entries',
          messages: [{ key: t.id, value: JSON.stringify({ transferId: t.id, account: t.to, amountMinor: t.amountMinor }) }],
        });
        await tx.sendOffsets({ consumerGroupId: groupId, topics: next });
        await tx.commit();
      } catch (err) {
        await tx.abort();
        if (!(err instanceof FrozenAccount)) throw err;
        await consumer.commitOffsets(next.flatMap(({ topic: tp, partitions }) => partitions.map((p) => ({ topic: tp, ...p }))));
      }
    },
  });
  return { consumer, producer };
}

module.exports = { startTransferProcessor, FrozenAccount };

=============== FILE: test/helpers/read-topic.js ===============
const { randomUUID } = require('node:crypto');

// readUncommitted: don't wait on transaction markers, keeps the test fast
async function readTopic(kafka, topic, { waitMs = 2000 } = {}) {
  const consumer = kafka.consumer({ groupId: `verify-${randomUUID()}`, readUncommitted: true });
  const values = [];
  try {
    await consumer.connect();
    await consumer.subscribe({ topic, fromBeginning: true });
    await consumer.run({ eachMessage: async ({ message }) => { values.push(JSON.parse(message.value.toString())); } });
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  } finally {
    await consumer.disconnect();
  }
  return values;
}

module.exports = { readTopic };

=============== FILE: test/transfer-processor.test.js ===============
const { randomUUID } = require('node:crypto');
const { Kafka, logLevel } = require('kafkajs');
const { KafkaContainer } = require('@testcontainers/kafka');
const { startTransferProcessor, FrozenAccount } = require('../src/transfer-processor');
const { readTopic } = require('./helpers/read-topic');

let container; let kafka; let processor;

beforeAll(async () => {
  container = await new KafkaContainer('confluentinc/cp-kafka:7.6.1').start();
  kafka = new Kafka({ brokers: [`${container.getHost()}:${container.getMappedPort(9093)}`], logLevel: logLevel.NOTHING });
  processor = await startTransferProcessor(kafka, {
    groupId: `tp-${randomUUID()}`,
    validate: async (t) => { if (t.from === 'acc-frozen') throw new FrozenAccount(t.from); },
  });
}, 120000);

afterAll(async () => {
  await processor.consumer.disconnect();
  await processor.producer.disconnect();
  await container.stop();
});

async function requestTransfer(t) {
  const producer = kafka.producer();
  await producer.connect();
  await producer.send({ topic: 'transfers.requested', messages: [{ key: t.id, value: JSON.stringify(t) }] });
  await producer.disconnect();
}

test('a valid transfer writes a balanced debit and credit', async () => {
  await requestTransfer({ id: 't-1', from: 'acc-a', to: 'acc-b', amountMinor: 500 });
  const entries = (await readTopic(kafka, 'ledger.entries')).filter((e) => e.transferId === 't-1');
  expect(entries.map((e) => e.amountMinor).sort()).toEqual([-500, 500]);
});

test('a transfer from a frozen account leaves nothing in the ledger', async () => {
  await requestTransfer({ id: 't-2', from: 'acc-frozen', to: 'acc-b', amountMinor: 900 });
  const entries = (await readTopic(kafka, 'ledger.entries')).filter((e) => e.transferId === 't-2');
  expect(entries).toEqual([]);
});
