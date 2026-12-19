'use strict';

async function publishArticle(store, cdn, article) {
  store.save(article);
  await cdn.purgeUrl(`/articles/${article.slug}`);
}

module.exports = { publishArticle };
