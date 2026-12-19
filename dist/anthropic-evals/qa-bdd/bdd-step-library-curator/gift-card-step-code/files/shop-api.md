# Test shop API (available as this.shop in step definitions)

- createCustomer(), signIn(customer)
- seedBasket(customer, { count, total })
- issueGiftCard(customer, { code, balance })
- giftCardBalance(code) -> number
- pay(customer, { card?, giftCard? }) -> { order: { status } }
  With both card and giftCard, the gift card is used first and the card pays the rest.
- cardCharged(payment, card) -> number
