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
