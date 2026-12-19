'use strict';

// In-memory stand-in for our Fastly service: caches every 200 by URL,
// indexes Surrogate-Key (space-separated, like Fastly), and supports the
// purge calls our API token is allowed to make.
class FakeFastly {
  constructor(origin) {
    this.origin = origin;
    this.cache = new Map();
    this.log = [];
  }
  get(url) {
    if (this.cache.has(url)) return { cache: 'HIT', ...this.cache.get(url) };
    const res = this.origin(url);
    const keys = (res.headers['Surrogate-Key'] || '').split(/\s+/).filter(Boolean);
    if (res.status === 200) this.cache.set(url, { body: res.body, keys });
    return { cache: 'MISS', body: res.body, keys };
  }
  async purgeUrl(url) { this.log.push(['url', url]); this.cache.delete(url); }
  async purgeKey(key) {
    this.log.push(['key', key]);
    for (const [url, e] of this.cache) if (e.keys.includes(key)) this.cache.delete(url);
  }
  async purgeAll() { this.log.push(['all']); this.cache.clear(); }
}

module.exports = { FakeFastly };
