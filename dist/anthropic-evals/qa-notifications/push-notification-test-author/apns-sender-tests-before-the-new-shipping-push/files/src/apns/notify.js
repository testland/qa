'use strict';

// deps: { client, tokens } ; tokens.forUser(id) -> string[], tokens.remove(token)
async function notifyShipped(deps, order) {
  const push = {
    headers: { 'apns-push-type': 'alert', 'apns-priority': '10' },
    payload: {
      aps: { alert: { title: 'Order shipped', body: `Order ${order.number} is on its way` }, sound: 'default' },
      route: `/orders/${order.id}`,
    },
  };
  for (const token of await deps.tokens.forUser(order.userId)) {
    const res = await deps.client.send(token, push);
    if (res.status === 410) {
      const reason = JSON.parse(res.body || '{}').reason;
      if (reason === 'Unregistered' || reason === 'ExpiredToken') await deps.tokens.remove(token);
    }
  }
}

module.exports = { notifyShipped };
