export const resolvers = {
  Query: {
    articles: (_p, { first }, ctx) =>
      ctx.mapper.articles.find({ limit: Math.min(first, 50), with: ['section'] }),
    article: (_p, { slug }, ctx) => ctx.mapper.articles.findOne({ where: { slug } }),
    viewer: (_p, _a, ctx) => ctx.viewer,
  },

  Viewer: {
    preferences: (viewer, _a, ctx) =>
      ctx.db.one('select theme, newsletter from preferences where user_id = $1', [viewer.id]),
    drafts: (viewer, _a, ctx) =>
      ctx.mapper.articles.find({
        where: { authorId: viewer.id, status: 'draft' },
        limit: 20,
        with: ['section', 'author'],
      }),
  },

  Article: {
    author: (article) => article.author,
    section: (article) => article.section,
    comments: (article, _a, ctx) => ctx.mapper.comments.find({ where: { articleId: article.id } }),
    readTime: (article, _a, ctx) => ctx.analytics.readTime(article.id),
  },

  Comment: {
    author: (comment) => comment.author,
  },
};
