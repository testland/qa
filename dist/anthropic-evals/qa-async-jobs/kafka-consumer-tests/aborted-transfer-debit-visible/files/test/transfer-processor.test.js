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
