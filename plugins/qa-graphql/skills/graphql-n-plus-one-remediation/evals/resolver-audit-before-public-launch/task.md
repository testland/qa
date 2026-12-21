# Pre-launch audit: per-row lookups in the newsroom API

## Problem Description

The newsroom GraphQL API goes public in January and the launch review wants a
written audit of every resolver that can turn one request into many database
or service calls, before load testing starts. Nothing is on fire yet; this is
the paper exercise so that load testing confirms what we already expect
instead of surprising us.

The resolvers are in `src/resolvers.js`. Data access goes through our own row
mapper in `src/data/mapper.js` (read its header comment, it is short), plus
the read-time service client in `src/clients/analytics.js`.

Please do not flag things for the sake of it. The review has limited time and
a false alarm costs the same attention as a real one.

## Output Specification

Write `docs/n-plus-one-audit.md`: one finding per resolver that fans out, each
with where it is, why it fans out, the fix you recommend and how a test would
prove the fix, then a summary table. Name the resolvers you checked and judged
safe, with the reason, in a short section of their own. Do not change any
code.

## Input Files

Extract the following files before beginning.

=============== FILE: src/schema.graphql ===============
type Author { id: ID!  name: String!  avatarUrl: String }
type Section { id: ID!  name: String! }
type Comment { id: ID!  body: String!  author: Author! }
type Preferences { theme: String!  newsletter: Boolean! }

type Article {
  id: ID!
  title: String!
  author: Author!
  section: Section!
  comments: [Comment!]!
  readTime: Int
}

type Viewer { id: ID!  preferences: Preferences!  drafts: [Article!]! }

type Query {
  articles(first: Int = 20): [Article!]!
  article(slug: String!): Article
  viewer: Viewer
}

=============== FILE: src/data/mapper.js ===============
// Row mapper over pg.
//
// find()/findOne() return plain rows. A relation named in `with` is joined
// into the same SELECT and set on the row as a value. Every other relation
// declared in RELATIONS is installed as a lazy getter: reading row.<name>
// runs that relation's own SELECT for that one row and returns a promise.
import { one, many } from './pool.js';

const RELATIONS = {
  articles: {
    author: (row) => one('select id, name, avatar_url as "avatarUrl" from authors where id = $1', [row.authorId]),
    section: (row) => one('select id, name from sections where id = $1', [row.sectionId]),
  },
  comments: {
    author: (row) => one('select id, name, avatar_url as "avatarUrl" from authors where id = $1', [row.authorId]),
  },
};

function attachLazy(table, row) {
  for (const [name, load] of Object.entries(RELATIONS[table] ?? {})) {
    if (name in row) continue; // already joined via `with`
    Object.defineProperty(row, name, { get: () => load(row), enumerable: false });
  }
  return row;
}

function table(name) {
  return {
    find: async ({ where = {}, limit = 100, with: include = [] } = {}) =>
      (await many(name, { where, limit, include })).map((row) => attachLazy(name, row)),
    findOne: async ({ where = {}, with: include = [] } = {}) => {
      const [row] = await many(name, { where, limit: 1, include });
      return row ? attachLazy(name, row) : null;
    },
  };
}

export const mapper = { articles: table('articles'), comments: table('comments') };

=============== FILE: src/clients/analytics.js ===============
// Read-time service, HTTP, p50 about 40 ms per call.
const BASE = process.env.ANALYTICS_URL;

export const analytics = {
  // GET /v1/read-time/:id -> { minutes }
  readTime: async (articleId) =>
    (await (await fetch(`${BASE}/v1/read-time/${articleId}`)).json()).minutes,

  // GET /v1/read-time?ids=a,b,c -> [{ articleId, minutes }], unknown ids omitted
  readTimes: async (articleIds) =>
    (await fetch(`${BASE}/v1/read-time?ids=${articleIds.join(',')}`)).json(),
};

=============== FILE: src/resolvers.js ===============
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
