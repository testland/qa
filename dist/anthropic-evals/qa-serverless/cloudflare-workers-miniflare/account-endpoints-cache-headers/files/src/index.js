import { authenticate } from './auth.js';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);

    if (url.pathname === '/api/products') {
      return json((await env.CATALOG.get('products', 'json')) ?? []);
    }

    if (url.pathname === '/api/me' || url.pathname === '/api/me/orders') {
      const user = await authenticate(request, env);
      if (!user) return json({ error: 'unauthorized' }, 401);
      if (url.pathname === '/api/me') {
        return json({ id: user.id, name: user.name, loyaltyPoints: user.points });
      }
      return json((await env.ORDERS.get(`orders:${user.id}`, 'json')) ?? []);
    }

    return json({ error: 'not_found' }, 404);
  },
};
