const { KafkaContainer } = require('@testcontainers/kafka');

module.exports = async () => {
  const container = await new KafkaContainer('confluentinc/cp-kafka:7.6.1').start();
  globalThis.__KAFKA__ = container;
  process.env.KAFKA_BROKERS = `${container.getHost()}:${container.getMappedPort(9093)}`;
};
