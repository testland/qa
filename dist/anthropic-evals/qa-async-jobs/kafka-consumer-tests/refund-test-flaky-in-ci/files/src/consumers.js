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
