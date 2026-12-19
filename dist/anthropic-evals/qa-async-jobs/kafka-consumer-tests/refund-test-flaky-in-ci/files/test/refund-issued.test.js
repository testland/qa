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
