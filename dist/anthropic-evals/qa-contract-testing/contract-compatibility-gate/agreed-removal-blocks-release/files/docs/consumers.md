# orders-api consumers

| consumer        | protocol | reads from Order                                    |
|-----------------|----------|-----------------------------------------------------|
| web-checkout    | REST     | id, status, lines, totals                           |
| mobile-app      | REST     | id, status, totals                                  |
| billing-service | gRPC     | id, customer_id, lines, total_cents, tax_cents      |
