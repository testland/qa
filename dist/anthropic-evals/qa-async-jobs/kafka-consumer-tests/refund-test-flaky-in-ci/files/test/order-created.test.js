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
