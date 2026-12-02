# Release 3.8

## Gift-card redemption (new)
- At checkout the customer enters a 16-digit gift-card code and 4-digit PIN.
- Balance is checked live against the GiftHub provider API.
- If the balance covers the order, the card pays in full; otherwise the
  remainder is paid by card or saved card (split payment).
- Gift cards are EUR only. Max 2 gift cards per order.
- New "check balance" page in the account area.

## Address-book refactor (no intended behaviour change)
- Addresses moved from the legacy `user_addresses` table to the new address
  service; 1.2M addresses migrated last week.
- Default-address logic rewritten (legacy picked the most recently used one
  when no default was set; the service requires an explicit default).
- Checkout pre-fills shipping and billing from the service.
- Per-country validation moved from the browser to the server.
- Edit and delete now call the service; the profile page was not redesigned.
