# Add the background inbox-sync push the iOS team asked for

## Problem Description

The iOS team wants the inbox to be up to date when a user opens the app, and
the unread badge to be right even for muted threads (we send no alert for
those today, so the badge drifts). Their request is in
`docs/ios-sync-request.md`; please read it, it is short.

Server side, pushes are built in `src/apns/payloads.js` and sent from
`src/notify.js`. The alert push for unmuted threads works and is tested; keep
it as it is.

I would like this built and tested on our side, and if anything in the request
will not work the way they expect, a short note back to the iOS team saying
what we did instead and why.

## Output Specification

- Add the new push to `src/apns/payloads.js` and send it from
  `src/notify.js`.
- Tests under `test/` that pin the payload and request headers of the new push
  and the sending behaviour in `notify.js`. `npm test` (`node --test`) must
  pass; keep the existing tests.
- `docs/ios-sync-reply.md`: the note back to the iOS team.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "chat-notifier",
  "version": "2.8.0",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/apns/payloads.js ===============
'use strict';

const TOPIC = 'com.example.chat';

function buildNewMessageAlert({ senderName, preview, unread, threadId }) {
  return {
    headers: {
      'apns-push-type': 'alert',
      'apns-priority': '10',
      'apns-topic': TOPIC,
    },
    payload: {
      aps: {
        alert: { title: senderName, body: preview },
        badge: unread,
        sound: 'default',
        'thread-id': threadId,
      },
      threadId,
    },
  };
}

module.exports = { buildNewMessageAlert, TOPIC };

=============== FILE: src/notify.js ===============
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

=============== FILE: test/payloads.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildNewMessageAlert } = require('../src/apns/payloads');

test('new-message alert carries title, preview and badge', () => {
  const { headers, payload } = buildNewMessageAlert({
    senderName: 'Sam', preview: 'lunch?', unread: 3, threadId: 't-9',
  });
  assert.equal(headers['apns-push-type'], 'alert');
  assert.deepEqual(payload.aps.alert, { title: 'Sam', body: 'lunch?' });
  assert.equal(payload.aps.badge, 3);
});

=============== FILE: docs/ios-sync-request.md ===============
# Request from iOS: background inbox sync

1. On **every** inbound message, including muted threads, send each of the
   user's iOS devices a silent push. We handle it in
   `application(_:didReceiveRemoteNotification:fetchCompletionHandler:)`.
2. Put the message itself in the push (`id`, `threadId`, `senderName`, `body`,
   `sentAt`) so the app can insert it into the local inbox without a network
   round trip. Each push = one message.
3. Include the current unread count as the badge in that same push, so the
   icon is right for muted threads too.
4. Please send it high priority so it arrives right away.

Our heaviest users get 200+ messages an hour in busy group threads.
