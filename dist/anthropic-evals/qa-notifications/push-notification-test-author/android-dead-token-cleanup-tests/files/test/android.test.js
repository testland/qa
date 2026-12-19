'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sendOrderUpdate } = require('../src/push/android');
const { memoryTokens } = require('../src/push/memory-tokens');

test('sends the order update to every device the user has', async () => {
  const calls = [];
  const messaging = {
    async sendToDevice(tokens, payload, options) {
      calls.push({ tokens, payload, options });
      return { successCount: 2, failureCount: 0, results: [{ messageId: 'a' }, { messageId: 'b' }] };
    },
  };
  const tokens = memoryTokens({ 7: ['tok-a', 'tok-b'] });
  const out = await sendOrderUpdate({ messaging, tokens }, 7, { id: 55, number: 'A-55', status: 'shipped' });
  assert.deepEqual(calls[0].tokens, ['tok-a', 'tok-b']);
  assert.equal(calls[0].payload.data.route, '/orders/55');
  assert.equal(out.sent, 2);
});
