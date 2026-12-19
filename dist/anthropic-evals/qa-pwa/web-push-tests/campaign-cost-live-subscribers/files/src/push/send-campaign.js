// Sends one campaign to every stored subscription.
// send(subscription, body, options) resolves when the push service answers 201
// and rejects with a PushServiceError otherwise.
export async function sendCampaign({ store, send, campaign, log = () => {} }) {
  const body = JSON.stringify({
    title: campaign.title,
    body: campaign.body,
    url: campaign.url,
    products: campaign.products, // carousel cards for the rich notification
  });
  const result = { sent: 0, removed: 0 };
  for (const subscription of await store.all()) {
    try {
      await send(subscription, body, { TTL: 86400, urgency: 'normal' });
      result.sent += 1;
    } catch (err) {
      // The push service rejected it, so the subscription is no good any more.
      await store.remove(subscription.endpoint);
      result.removed += 1;
      log(`removed ${subscription.endpoint}: ${err.statusCode}`);
    }
  }
  return result;
}
