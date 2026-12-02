| Squad    | People | Owns                                     |
|----------|-------:|------------------------------------------|
| Checkout |      4 | cart, discounts, payments, receipts      |
| Search   |      3 | search, filters, recommendations         |
| Accounts |      3 | sign-up, login, profile, saved cards     |
| Platform |      4 | admin tool, emails, exports              |

We deploy to production several times a day behind feature flags. Big
launches (new checkout, new search ranking) happen a few times a year.
Automated E2E regression covers checkout and accounts; search and the admin
tool have unit tests only.
