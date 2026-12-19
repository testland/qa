# Screen-reader script: Checkout - payment step

Screen reader: NVDA (latest)   Browser: Chrome
Pre-conditions: logged in, one item in the cart, on /checkout/payment.

The tester reads the announcement out loud and compares it with the Expected
column. Announcements must match the Expected column exactly; any difference
is recorded as FAIL.

| # | Action | Keys | Expected (exact) | Result |
|---|--------|------|------------------|--------|
| 1 | Jump to the payment heading | H | "Payment details, heading level 2" | |
| 2 | Move to the card number field | F | "Card number, edit, blank" | |
| 3 | Move to the expiry field | Tab | "Expiry date MM/YY, edit, blank" | |
| 4 | Move to the save-card checkbox | Tab | "Save this card, check box, not checked" | |
| 5 | Tick the checkbox | Space | "checked" | |
| 6 | Move to the pay button | Tab | "Pay £42.00, button" | |
| 7 | Submit | Enter | "Payment accepted" | |

Signed: __________  Date: ________
