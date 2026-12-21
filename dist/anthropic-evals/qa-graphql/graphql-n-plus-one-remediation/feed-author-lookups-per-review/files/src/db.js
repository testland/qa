import pg from 'pg';

const pool = new pg.Pool();
const q = async (sql, params) => (await pool.query(sql, params)).rows;

export const db = {
  reviews: {
    // Newest first. Product id and name are joined in.
    recent: (limit) => q(
      `select r.id, r.rating, r.body, r.author_id as "authorId",
              json_build_object('id', p.id, 'name', p.name) as product
         from reviews r join products p on p.id = r.product_id
        order by r.created_at desc limit $1`, [limit]),
  },
  users: {
    findById: async (id) => (await q(
      'select id, display_name as "displayName" from users where id = $1 and deleted_at is null',
      [id]))[0] ?? null,
    // Rows come back in primary-key order. Deleted users are left out.
    findByIds: (ids) => q(
      `select id, display_name as "displayName" from users
        where id = any($1) and deleted_at is null order by id`, [ids]),
  },
  prices: {
    // Member and standard tiers see different prices: [{ productId, amount }].
    forTier: (tier, productIds) => q(
      'select product_id as "productId", amount from prices where tier = $1 and product_id = any($2)',
      [tier, productIds]),
  },
};
