const list = document.querySelector('[data-testid="feed-list"]');
const banner = document.querySelector('[data-testid="offline-banner"]');
const FEED_CACHE = 'feed-data-v3';

function render(items) {
  list.innerHTML = items
    .map((i) => `<li data-testid="feed-item" data-id="${i.id}">${i.title}</li>`)
    .join('');
}

// Saved copy first, then the network copy when it arrives.
async function load() {
  const cache = await caches.open(FEED_CACHE);
  const saved = await cache.match('/api/feed');
  if (saved) render(await saved.json());
  try {
    const res = await fetch('/api/feed');
    await cache.put('/api/feed', res.clone());
    render(await res.json());
    banner.hidden = true;
  } catch {
    banner.hidden = false;
  }
}

window.addEventListener('offline', () => { banner.hidden = false; });
window.addEventListener('online', () => { banner.hidden = true; });

load();
