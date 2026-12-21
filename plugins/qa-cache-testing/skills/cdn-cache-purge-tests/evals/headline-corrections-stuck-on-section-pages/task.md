# Corrected headlines stay wrong on the home page and section pages for half an hour

## Problem Description

The newsroom site sits behind Fastly. When an editor corrects a headline, the
article page updates straight away, but the home page, the section listing
(including page 2 and beyond, where older stories sit) and the RSS feed keep
the old headline until their edge TTL runs out, up to 30 minutes. Legal asked
us to fix this after a correction to a court story took 25 minutes to show on
the home page.

Editors publish around 120 corrections and updates a day, across about 9,000
live articles. New stories appearing on listings a few minutes late is fine;
corrections to stories already on a page are the problem.

`publishArticle` purges only the article's own URL today. The repo has an
in-memory stand-in for the Fastly edge in `test/helpers/fake-fastly.js` that
mirrors how our service caches and purges; please use it for the tests.

## Output Specification

- Change `src/` so that a correction reaches every cached page that shows the
  article.
- Extend `test/publish.test.js` (or add test files) to prove it through the
  fake edge. `npm test` must pass and the existing test must stay.
- Do not change `test/helpers/fake-fastly.js`.

## Input Files

Extract the following files before beginning.

=============== FILE: package.json ===============
{
  "name": "newsroom-web",
  "version": "5.2.1",
  "private": true,
  "scripts": { "test": "node --test" }
}

=============== FILE: src/render.js ===============
'use strict';

const EDGE_TTL = 'public, max-age=0, s-maxage=1800';
const PAGE_SIZE = 2;

const li = (a) => `<li><a href="/articles/${a.slug}">${a.headline}</a></li>`;

function page(body) {
  return { status: 200, headers: { 'Cache-Control': EDGE_TTL }, body };
}

function renderArticle(a) {
  return page(`<h1>${a.headline}</h1><p>${a.body}</p>`);
}

function renderSection(section, n, all) {
  const list = all.filter((a) => a.section === section);
  const slice = list.slice((n - 1) * PAGE_SIZE, n * PAGE_SIZE);
  return page(`<ul>${slice.map(li).join('')}</ul>`);
}

function renderHome(all) {
  return page(`<ul>${all.slice(0, 4).map(li).join('')}</ul>`);
}

function renderFeed(all) {
  return page(all.map((a) => `<item><title>${a.headline}</title></item>`).join(''));
}

module.exports = { renderArticle, renderSection, renderHome, renderFeed, PAGE_SIZE };

=============== FILE: src/router.js ===============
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

=============== FILE: src/publish.js ===============
'use strict';

async function publishArticle(store, cdn, article) {
  store.save(article);
  await cdn.purgeUrl(`/articles/${article.slug}`);
}

module.exports = { publishArticle };

=============== FILE: test/helpers/fake-fastly.js ===============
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

=============== FILE: test/publish.test.js ===============
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { FakeFastly } = require('./helpers/fake-fastly');
const { route } = require('../src/router');
const { publishArticle } = require('../src/publish');

function makeStore(articles) {
  const rows = [...articles];
  return {
    list: () => rows,
    bySlug: (s) => rows.find((a) => a.slug === s),
    save: (a) => { rows[rows.findIndex((x) => x.id === a.id)] = a; },
  };
}

const seed = [
  { id: 5, slug: 'harbour-plan', section: 'local', headline: 'Harbour plan approved', body: '...' },
  { id: 4, slug: 'budget-vote', section: 'politics', headline: 'Budget vote delayed', body: '...' },
  { id: 3, slug: 'rail-strike', section: 'local', headline: 'Rail strike called off', body: '...' },
  { id: 2, slug: 'court-ruling', section: 'local', headline: 'Court rules for council', body: '...' },
  { id: 1, slug: 'school-merger', section: 'local', headline: 'Schools to merge', body: '...' },
];

test('a correction is visible on the article page', async () => {
  const store = makeStore(seed);
  const edge = new FakeFastly((url) => route(url, store));
  edge.get('/articles/court-ruling');
  await publishArticle(store, edge, { ...store.bySlug('court-ruling'), headline: 'Court rules against council' });
  assert.match(edge.get('/articles/court-ruling').body, /rules against council/);
});
