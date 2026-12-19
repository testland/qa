# Step library

Every sentence below has step code. `<...>` marks a parameter.

| Sentence | Notes |
|---|---|
| Given a signed-in customer | Creates a customer and signs them in. |
| Given the customer has a delivered order "<id>" containing: | Data table: sku, name, qty, price. Paid by card ending 4242. Delivered today. |
| Given the card used for order "<id>" has since expired | |
| Given the item "<sku>" on order "<id>" was bought in the clearance sale | |
| When the customer opens order "<id>" | |
| Then the order shows <n> items | |
| Then the order total is <amount> | |
| Then the card ending <digits> is refunded <amount> | Asserts a refund to that card. |
| Then the account balance shows <amount> store credit | |
