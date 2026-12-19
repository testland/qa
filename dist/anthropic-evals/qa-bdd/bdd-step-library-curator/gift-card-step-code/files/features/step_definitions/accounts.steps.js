const { Given } = require('@cucumber/cucumber');

Given('a signed-in customer', async function () {
  this.customer = await this.shop.createCustomer();
  await this.shop.signIn(this.customer);
});
