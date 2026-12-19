'use strict';

const { Bus } = require('./bus');
const { OrderSummaryProjection } = require('./projections/orderSummary');
const { LoyaltyProjection } = require('./projections/loyalty');
const { ShippingNotifier } = require('./shippingNotifier');

function createApp({ mailer }) {
  const bus = new Bus();
  const orderSummary = new OrderSummaryProjection();
  const loyalty = new LoyaltyProjection();
  const notifier = new ShippingNotifier(mailer);
  for (const subscriber of [orderSummary, loyalty, notifier]) {
    bus.subscribe((e) => subscriber.handle(e));
  }
  return { bus, orderSummary, loyalty };
}

module.exports = { createApp };
