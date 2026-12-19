/* workbox-precaching, workbox-routing, workbox-strategies, workbox-expiration,
   workbox-recipes runtime: trimmed */
cleanupOutdatedCaches();
precacheAndRoute([{"revision":"3b1f0c9e2a7d4c51","url":"index.html"},{"revision":null,"url":"assets/index-3f9a1c2b.js"},{"revision":null,"url":"assets/index-8e21d0aa.css"},{"revision":null,"url":"assets/logo-77c1e0b4.svg"},{"revision":"9f0e4d2a11c3b7e8","url":"manifest.webmanifest"},{"revision":null,"url":"/offline.html"}]);

pageCache();
imageCache({ maxEntries: 120 });
offlineFallback({ pageFallback: '/offline.html' });
