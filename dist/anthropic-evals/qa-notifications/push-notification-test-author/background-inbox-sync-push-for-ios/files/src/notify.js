'use strict';

const { buildNewMessageAlert } = require('./apns/payloads');

// deps: { devices, inbox, apns }
//   devices.iosTokensFor(userId) -> string[]
//   inbox.unreadCount(userId)    -> number
//   inbox.isMuted(userId, threadId) -> boolean
//   apns.send(token, { headers, payload }) -> Promise
async function onInboundMessage(deps, message) {
  const { recipientId, threadId, senderName, body } = message;
  if (deps.inbox.isMuted(recipientId, threadId)) return;
  const push = buildNewMessageAlert({
    senderName,
    preview: body.slice(0, 120),
    unread: deps.inbox.unreadCount(recipientId),
    threadId,
  });
  for (const token of deps.devices.iosTokensFor(recipientId)) {
    await deps.apns.send(token, push);
  }
}

module.exports = { onInboundMessage };
