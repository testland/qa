'use strict';

// Public pages: short browser TTL, long edge TTL, purged by tag on write.
// (Was Surrogate-Key on Fastly; Cache-Tag is the Cloudflare equivalent.)
function publicCacheHeaders(tags) {
  return {
    'Cache-Control': 'public, max-age=60, s-maxage=3600',
    'Cache-Tag': tags.join(' '),
  };
}

module.exports = { publicCacheHeaders };
