export function createInventory(seed = { 'SKU-100': 12, 'SKU-200': 40 }) {
  const onHand = new Map(Object.entries(seed));
  return {
    get: (sku) => onHand.get(sku) ?? 0,
    adjust(sku, delta) {
      const next = (onHand.get(sku) ?? 0) + delta;
      onHand.set(sku, next);
      return next;
    },
  };
}
