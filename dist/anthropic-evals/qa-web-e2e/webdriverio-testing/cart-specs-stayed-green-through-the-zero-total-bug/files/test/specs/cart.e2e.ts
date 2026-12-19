import { $, expect } from '@wdio/globals';
import CartPage from '../pageobjects/cart.page';

describe('cart', () => {
  beforeEach(async () => {
    await CartPage.open('three-items');
  });

  it('shows every line item with a price', async () => {
    const lines = await CartPage.lines;
    lines.forEach(async (line) => {
      await expect(line.$('[data-test=line-price]')).toBeDisplayed();
    });
  });

  it('shows the order total', async () => {
    await CartPage.expectTotal('$42.00');
  });

  it('applies the discount code', async () => {
    await CartPage.applyDiscount('WINTER10');
    await expect($('[data-test=discount-row]')).toHaveText('-$4.20');
    await CartPage.expectTotal('$37.80');
  });

  it('shows the item count in the header', async () => {
    await expect($('[data-test=cart-count]')).toHaveText('3');
  });
});
