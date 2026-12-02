import { test as base } from '@playwright/test';
import { seedStore, deleteStore, createCart } from './support/seed-api';

type Shop = { storeSlug: string; cartId: string };

export const test = base.extend<{ shop: Shop }>({
  shop: async ({ request }, use) => {
    const storeSlug = 'qa-store';
    await seedStore(request, storeSlug);
    const cartId = await createCart(request, storeSlug);
    await use({ storeSlug, cartId });
    await deleteStore(request, storeSlug); // also deletes its carts
  },
});

export { expect } from '@playwright/test';
