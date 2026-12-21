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
