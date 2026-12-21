'use strict';

const r = require('./render');

function route(url, store) {
  const all = store.list(); // newest first
  let m;
  if (url === '/') return r.renderHome(all);
  if (url === '/feed.xml') return r.renderFeed(all);
  if ((m = url.match(/^\/articles\/([\w-]+)$/))) return r.renderArticle(store.bySlug(m[1]));
  if ((m = url.match(/^\/section\/(\w+)(?:\?page=(\d+))?$/))) {
    return r.renderSection(m[1], Number(m[2] || 1), all);
  }
  return { status: 404, headers: {}, body: 'not found' };
}

module.exports = { route };
