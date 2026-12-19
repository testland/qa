import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching';
import { pageCache, imageCache, offlineFallback } from 'workbox-recipes';

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

pageCache();
imageCache({ maxEntries: 120 });
offlineFallback({ pageFallback: '/offline.html' });
