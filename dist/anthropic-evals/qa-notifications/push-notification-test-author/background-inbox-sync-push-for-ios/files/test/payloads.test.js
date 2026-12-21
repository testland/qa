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
