import type { APIRequestContext } from '@playwright/test';

// Test-support endpoints. Store slugs must be unique within the environment
// (409 otherwise). Seeding a store takes about 3 s.
export async function seedStore(request: APIRequestContext, slug: string): Promise<void> {
  const res = await request.post('/api/test-support/stores', { data: { slug, products: 200 } });
  if (!res.ok()) throw new Error(`seedStore ${slug}: ${res.status()} ${await res.text()}`);
}

export async function deleteStore(request: APIRequestContext, slug: string): Promise<void> {
  await request.delete(`/api/test-support/stores/${slug}`);
}

export async function createCart(request: APIRequestContext, slug: string): Promise<string> {
  const res = await request.post(`/api/test-support/stores/${slug}/carts`);
  return (await res.json()).cartId;
}

export async function deleteCart(request: APIRequestContext, slug: string, cartId: string): Promise<void> {
  await request.delete(`/api/test-support/stores/${slug}/carts/${cartId}`);
}
