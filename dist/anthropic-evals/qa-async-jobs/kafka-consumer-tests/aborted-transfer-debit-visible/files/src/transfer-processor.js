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
