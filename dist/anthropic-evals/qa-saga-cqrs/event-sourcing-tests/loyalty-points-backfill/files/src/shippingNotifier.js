'use strict';

// "Your order is on its way" email.
class ShippingNotifier {
  constructor(mailer) {
    this.mailer = mailer;
  }

  handle(e) {
    if (e.type !== 'OrderShipped') return;
    this.mailer.send({ to: e.customerId, template: 'order-shipped', orderId: e.orderId });
  }
}

module.exports = { ShippingNotifier };
