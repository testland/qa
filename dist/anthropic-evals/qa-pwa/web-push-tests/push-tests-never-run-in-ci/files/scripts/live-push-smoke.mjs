import webpush from 'web-push';

webpush.setVapidDetails(
  'mailto:push-team@example.com',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY,
);
const subscription = JSON.parse(process.env.TEST_SUBSCRIPTION_JSON);
const res = await webpush.sendNotification(subscription, JSON.stringify({ title: 'CI smoke' }));
console.log('push service answered', res.statusCode);
