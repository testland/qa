import { precacheAndRoute } from 'workbox-precaching';
import { pageCache, staticResourceCache, imageCache, offlineFallback } from 'workbox-recipes';

precacheAndRoute(self.__WB_MANIFEST);

pageCache();
staticResourceCache();
imageCache();
offlineFallback();
