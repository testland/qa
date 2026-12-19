const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('a signed-in customer', async function () {
  this.customer = await this.api.createSignedInCustomer();
});

Given('the customer has an unshipped order', async function () {
  this.order = await this.api.createOrder(this.customer, { status: 'Paid' });
});

Given('the customer has a dispatched order', async function () {
  this.order = await this.api.createOrder(this.customer, { status: 'Dispatched' });
});

Given('the order is marked as delivered', async function () {
  await this.api.markDelivered(this.order.id);
});

When('the customer cancels the order', async function () {
  this.result = await this.api.cancel(this.customer, this.order.id);
});

When('the customer opens the order', async function () {
  await this.api.viewOrder(this.customer, this.order.id);
});

Then('the order status is {string}', async function (status) {
  assert.equal((await this.api.getOrder(this.order.id)).status, status);
});

Then('a refund is issued to the original card', async function () {
  assert.ok(await this.api.refundExists(this.order.id, 'card'));
});

Then('the cancellation is refused', function () {
  assert.equal(this.result.accepted, false);
});

Then('the delivery date is shown', async function () {
  assert.ok((await this.api.viewOrder(this.customer, this.order.id)).deliveredOn);
});

Then('a review link is shown', async function () {
  assert.ok((await this.api.viewOrder(this.customer, this.order.id)).reviewUrl);
});
