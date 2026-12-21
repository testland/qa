import DataLoader from 'dataloader';

// Prices were the hot spot in the October profile. Batching them took the
// product grid from 40 queries to 1.
let priceLoader;

export function getPriceLoader(db, viewer) {
  if (!priceLoader) {
    priceLoader = new DataLoader(async (productIds) => {
      const rows = await db.prices.forTier(viewer.tier, [...productIds]);
      return productIds.map((id) => rows.find((r) => r.productId === id)?.amount ?? null);
    });
  }
  return priceLoader;
}
