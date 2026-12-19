# Step library

Search here before adding a step. Grouped by domain.

## Accounts (accounts.steps.js)
- `a signed-in customer`: creates a customer and signs them in; sets this.customer.

## Basket (basket.steps.js)
- `the basket contains {int} item(s) worth £{float}`: seeds the signed-in customer's basket.

## Payment (payment.steps.js)
- `the customer pays by card`: pays the basket with the test card.
- `the order is confirmed`: asserts the last payment produced a confirmed order.
- `the card is charged £{float}`: asserts the test card was charged that amount.
