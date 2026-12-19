const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('an authenticated user', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

Given('an admin is logged in', async function () {
  this.user = await this.shop.createUser({ role: 'admin' });
  await this.shop.signIn(this.user);
});

When('the admin refunds the order', async function () {
  this.refund = await this.shop.refund(this.user, this.order.id);
});

Then('the profile shows the email address', async function () {
  assert.ok((await this.shop.profile(this.user)).email);
});
