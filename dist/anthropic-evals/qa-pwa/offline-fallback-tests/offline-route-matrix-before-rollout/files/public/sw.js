const VERSION = 'v31';
const PRECACHE = `precache-${VERSION}`;
const RUNTIME = `runtime-${VERSION}`;
const PRECACHE_URLS = ['/', '/offline.html', '/assets/app.4f9c2e1b.js', '/assets/app.91ab0c3d.css'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(PRECACHE).then((c) => c.addAll(PRECACHE_URLS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (!key.endsWith(VERSION)) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function putInRuntime(request, response) {
  if (response.ok) {
    const cache = await caches.open(RUNTIME);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => putInRuntime(request, res))
        .catch(async () => (await caches.match(request)) ?? caches.match('/offline.html')),
    );
    return;
  }

  if (url.pathname.startsWith('/img/')) {
    event.respondWith(
      caches.match(request).then((hit) => hit ?? fetch(request).then((res) => putInRuntime(request, res))),
    );
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    // Show the cached copy straight away and refresh it in the background.
    event.respondWith((async () => {
      const cached = await caches.match(request);
      const network = fetch(request).then((res) => putInRuntime(request, res));
      return cached ?? network;
    })());
  }
});
