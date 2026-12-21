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
