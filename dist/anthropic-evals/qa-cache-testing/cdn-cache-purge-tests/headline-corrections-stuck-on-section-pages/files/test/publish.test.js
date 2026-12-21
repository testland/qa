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
