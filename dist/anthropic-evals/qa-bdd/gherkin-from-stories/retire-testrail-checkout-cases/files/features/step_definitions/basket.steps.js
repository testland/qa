const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('the customer is signed in', async function () {
  this.customer = await this.shop.signIn('checkout-user@example.test');
});

When('the customer adds {string} to the basket', async function (sku) {
  await this.shop.addToBasket(sku);
});

When('the customer removes {string} from the basket', async function (sku) {
  await this.shop.removeFromBasket(sku);
});

Then('the basket contains {int} item(s)', async function (count) {
  assert.equal(await this.shop.basketCount(), count);
});

Then('the basket line {string} costs {string}', async function (name, price) {
  assert.equal(await this.shop.basketLinePrice(name), price);
});

Then('the basket is empty', async function () {
  assert.equal(await this.shop.basketCount(), 0);
});
