'use strict';

// The request handler always passes its own copy of the product, so this
// updates it in place.
function applyOverride(product, override) {
  const discounted = Math.round((product.price * (100 - override.percentOff)) / 100);
  product.price = Math.max(discounted, override.floor ?? 1);
  if (!product.tags.includes('on-sale')) product.tags.push('on-sale');
  return product;
}

function cartTotal(catalog, lines) {
  return lines.reduce((sum, { sku, qty }) => {
    const product = catalog.find((p) => p.sku === sku);
    return sum + product.price * qty;
  }, 0);
}

function byTag(catalog, tag) {
  return catalog.filter((p) => p.tags.includes(tag));
}

module.exports = { applyOverride, cartTotal, byTag };
