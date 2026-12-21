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
