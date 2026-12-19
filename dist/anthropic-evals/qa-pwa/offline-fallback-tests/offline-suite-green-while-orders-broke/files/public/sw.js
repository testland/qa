const SHELL = 'shell-v18';
const DATA = 'orders-v18';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((cache) => cache.addAll(['/', '/app.js'])));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== SHELL && key !== DATA) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.pathname === '/api/orders') {
    // Network first so the floor sees live orders; cached copy for when Wi-Fi drops.
    event.respondWith(
      fetch(request)
        .then((response) => {
          caches.open(DATA).then((cache) => cache.put(request, response));
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  // App shell: cache first.
  event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
});
