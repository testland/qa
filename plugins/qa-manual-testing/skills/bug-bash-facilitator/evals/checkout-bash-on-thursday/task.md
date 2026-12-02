# Set up Thursday's bug bash on the new checkout

## Problem Description

My engineering manager wants the whole team to hammer on the new checkout
before release 2.14 goes out next week, and asked me to organise it. His
message is below. He will run the session himself on the day; I am preparing
everything for him and for the people attending.

The release notes, who is coming, and the current state of staging are in the
files below. Ten people are joining live; two support colleagues in Singapore
want to take part but cannot be online at 14:00 our time.

## Output Specification

Create two files:

1. `bug-bash/invite.md`: what goes out to everyone taking part today: what
   they will be doing, what is ready for them, where findings go, and anything
   they must do beforehand.
2. `bug-bash/run-sheet.md`: what the manager uses on Thursday: the timeline of
   the session minute by minute, who does what, what is checked before it
   starts, and how findings are handled during and right after it.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/em-message.md ===============
Let's do a bug bash on the new checkout this Thursday (Dec 3), 14:00-15:30.
Everyone just test checkout for an hour or so and drop whatever you find in
#bugbash. Can you put together the invite and whatever I need on the day?
I'll run it.

=============== FILE: docs/release-2.14.md ===============
# Release 2.14 - checkout (target: 2026-12-09)

1. Discount engine rewrite: promo codes can stack (max 2), minimum-basket
   codes, percentage and fixed-amount codes.
2. Saved cards (Stripe test mode on staging), including card removal.
3. EU accounts see VAT-inclusive prices and a VAT line on the receipt.
4. Guest checkout (no account), with optional account creation after paying.
5. New order confirmation email (HTML + plain text).

=============== FILE: docs/attendees.md ===============
| Name   | Role                    | Notes                         |
|--------|-------------------------|-------------------------------|
| Ana    | Backend dev, checkout   | built the discount engine     |
| Bilal  | Frontend dev, checkout  | built guest checkout          |
| Chen   | Backend dev, payments   | saved cards                   |
| Dora   | Frontend dev, search    | has never used the checkout   |
| Emil   | Backend dev, accounts   |                               |
| Femi   | Product manager         |                               |
| Gosia  | Designer                |                               |
| Hugo   | QA engineer             |                               |
| Iris   | Support lead (EU)       | handles VAT tickets           |
| Jonas  | Data analyst            | first bug bash                |
| Lin    | Support (Singapore)     | cannot attend live            |
| Ama    | Support (Singapore)     | cannot attend live            |

=============== FILE: docs/staging.md ===============
# Staging status (updated Tue 2026-12-01)

- URL: https://staging.shop.test
- Currently deployed: 2.14.0-rc1 (commit 3a77c01).
- 2.14.0-rc2 (commit 8d0e4f2) deploys Wed 2026-12-02 18:00. It contains the
  discount-engine fixes from last week's code review; rc1 still has the old
  stacking bug that is already fixed in rc2.
- The shared test logins were wiped in last week's data reset. No seeded
  accounts, promo codes or saved cards exist on staging right now.
- Stripe test mode is enabled; standard Stripe test cards work.
