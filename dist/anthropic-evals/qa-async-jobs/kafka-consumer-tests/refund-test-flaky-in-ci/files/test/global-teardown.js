module.exports = async () => {
  await globalThis.__KAFKA__.stop();
};
