const assert = require('node:assert/strict');
const { When, Then } = require('@cucumber/cucumber');

When('the customer pays by card', async function () {
  this.payment = await this.shop.pay(this.customer, { card: 'test-visa' });
});

Then('the order is confirmed', function () {
  assert.equal(this.payment.order.status, 'confirmed');
});

Then('the card is charged £{float}', async function (amount) {
  assert.equal(await this.shop.cardCharged(this.payment, 'test-visa'), amount);
});
