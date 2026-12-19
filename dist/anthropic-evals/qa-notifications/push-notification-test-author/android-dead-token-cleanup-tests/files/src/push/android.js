'use strict';

const DEAD = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
]);

// deps: { messaging, tokens }
//   tokens.forUser(userId) -> Promise<string[]>
//   tokens.remove(token)   -> Promise<void>
async function sendOrderUpdate({ messaging, tokens }, userId, order) {
  const userTokens = await tokens.forUser(userId);
  if (userTokens.length === 0) return { sent: 0, removed: 0 };

  const payload = {
    notification: { title: 'Order update', body: `Order ${order.number} is ${order.status}` },
    data: { orderId: String(order.id), route: `/orders/${order.id}` },
  };

  let response;
  try {
    response = await messaging.sendToDevice(userTokens, payload, { priority: 'high' });
  } catch (err) {
    console.warn('android push batch failed', err.code || err.message);
    return { sent: 0, removed: 0 };
  }

  let removed = 0;
  for (const [i, result] of response.results.entries()) {
    if (result.error && DEAD.has(result.error.code)) {
      await tokens.remove(userTokens[i]);
      removed += 1;
    }
  }
  return { sent: response.successCount, removed };
}

module.exports = { sendOrderUpdate };
