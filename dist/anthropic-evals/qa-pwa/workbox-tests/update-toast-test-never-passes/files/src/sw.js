import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';

const BUILD_ID = '__BUILD_ID__';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'GET_BUILD') event.ports[0].postMessage(BUILD_ID);
});
