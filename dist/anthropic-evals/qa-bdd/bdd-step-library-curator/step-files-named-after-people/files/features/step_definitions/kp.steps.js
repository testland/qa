const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('a user is logged in', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

When('the user adds {string} to the basket', async function (sku) {
  await this.shop.addToBasket(this.user, sku);
});

Then('the basket contains {int} item(s)', async function (count) {
  assert.equal(await this.shop.basketCount(this.user), count);
});
