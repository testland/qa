import test from 'node:test';
import assert from 'node:assert/strict';
import { sendCampaign } from '../src/push/send-campaign.js';

function memoryStore(endpoints) {
  const subs = new Map(endpoints.map((e) => [e, { endpoint: e, keys: { p256dh: 'p', auth: 'a' } }]));
  return {
    all: async () => [...subs.values()],
    remove: async (endpoint) => { subs.delete(endpoint); },
    size: () => subs.size,
  };
}

const campaign = { title: 'Winter sale', body: 'Up to 40% off', url: '/sale', products: [] };

test('sends the campaign to every subscriber', async () => {
  const store = memoryStore(['https://push.example/a', 'https://push.example/b']);
  const result = await sendCampaign({ store, campaign, send: async () => {} });
  assert.equal(result.sent, 2);
  assert.equal(store.size(), 2);
});
