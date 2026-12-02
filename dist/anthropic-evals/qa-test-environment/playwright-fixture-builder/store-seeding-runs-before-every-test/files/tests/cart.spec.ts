import { test, expect } from './fixtures';

test('adds an item to the cart', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/p/KB-101?cart=${shop.cartId}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('cart-count')).toHaveText('1');
});

test('empty cart shows the empty state', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/cart/${shop.cartId}`);
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});

test('coupon applies to the cart total', async ({ page, shop }) => {
  await page.goto(`/s/${shop.storeSlug}/p/MN-270?cart=${shop.cartId}`);
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await page.goto(`/s/${shop.storeSlug}/cart/${shop.cartId}`);
  await page.getByLabel('Coupon').fill('TEN');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.getByTestId('cart-total')).toHaveText('£170.10');
});
