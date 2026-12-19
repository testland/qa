const { Given, When } = require('@cucumber/cucumber');

Given('the profile service is reachable', async function () {
  await this.shop.ping('profile');
});

When('the user starts a return', async function () {
  this.ret = await this.shop.startReturn(this.user, this.order.id);
});
