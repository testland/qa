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
