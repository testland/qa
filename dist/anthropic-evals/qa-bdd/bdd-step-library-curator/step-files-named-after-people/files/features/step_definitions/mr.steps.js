const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('the user is logged in', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

Given('I am logged in', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

When('the user places an order for {string}', async function (sku) {
  this.order = await this.shop.placeOrder(this.user, sku);
});

Then('the order status is {string}', async function (status) {
  assert.equal((await this.shop.getOrder(this.order.id)).status, status);
});
