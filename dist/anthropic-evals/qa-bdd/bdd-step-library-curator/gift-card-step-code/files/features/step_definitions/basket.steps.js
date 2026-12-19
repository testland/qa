const { Given } = require('@cucumber/cucumber');

Given('the basket contains {int} item(s) worth £{float}', async function (count, total) {
  await this.shop.seedBasket(this.customer, { count, total });
});
