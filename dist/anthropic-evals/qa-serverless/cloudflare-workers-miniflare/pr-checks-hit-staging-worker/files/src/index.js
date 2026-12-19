export { Cart } from './cart.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const sku = url.pathname.match(/^\/catalog\/([\w-]+)$/)?.[1];
    if (sku && request.method === 'GET') {
      const item = await env.CATALOG.get(`sku:${sku}`, 'json');
      return item ? Response.json(item) : new Response('not found', { status: 404 });
    }

    const cartId = url.pathname.match(/^\/cart\/([\w-]+)$/)?.[1];
    if (!cartId) return new Response('not found', { status: 404 });
    const cart = env.CART.get(env.CART.idFromName(cartId));

    if (request.method === 'GET') return Response.json(await cart.list());
    const { sku: itemSku, qty } = await request.json();
    if (request.method === 'POST') return Response.json(await cart.add(itemSku, qty));
    if (request.method === 'DELETE') return Response.json(await cart.remove(itemSku));
    return new Response('method not allowed', { status: 405 });
  },
};
