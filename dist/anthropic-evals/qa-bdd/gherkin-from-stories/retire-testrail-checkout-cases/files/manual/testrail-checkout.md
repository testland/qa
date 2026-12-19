# TestRail export: Checkout (3 cases)

## C101 Add a product to the basket
Preconditions: test user is logged in.

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Navigate to /products/sku-001 | Product page for "Desk lamp" is shown |
| 2 | Click the "Add to basket" button | Basket badge in the header shows 1 |
| 3 | Click the basket icon | Basket lists "Desk lamp", qty 1, £24.99 |

## C102 Order delivered to Germany is charged German VAT
Preconditions: none.

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Open /login, type the test user's email and password, click "Sign in" | Account menu shows the user's name |
| 2 | Add SKU-001 to the basket (as in C101) | Badge shows 1 |
| 3 | Click "Checkout" | Checkout page opens |
| 4 | Select "Germany" from the Country dropdown | VAT line shows 19% |
| 5 | Click "Place order" | Confirmation page shows an order number. Note the number. |
| 6 | Open My account > Orders | The noted order is listed with status "Paid" |

## C103 An empty basket cannot be checked out
Preconditions: test user is logged in; basket is empty.

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Click the basket icon | Basket page says "Your basket is empty" |
| 2 | Hover the "Checkout" button | Button is greyed out and cannot be clicked |
