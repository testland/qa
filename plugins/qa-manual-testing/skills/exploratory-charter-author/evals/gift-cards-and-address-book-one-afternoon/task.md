# Plan Lena's exploratory afternoon on the 3.8 changes

## Problem Description

Release 3.8 has two changes nobody has scripted tests for yet, and the PM
wants an experienced tester to explore them before we write anything
automated. Lena has Thursday afternoon blocked for it. The PM's request, what
changed in 3.8 and what is available on staging are below.

Lena likes to start with a written plan she can work from and report
against. She knows the product well but has not seen either change.

## Output Specification

Write what Lena works from on Thursday in `docs/exploratory/` (one file or
several, your call). It must be complete enough that she can start without
asking anyone a question and report against it when she is done.

## Input Files

Extract the following files before beginning.

=============== FILE: notes/pm-ask.md ===============
Can you set up an exploratory session for Lena on Thursday afternoon,
13:00-16:00? It should cover the new gift-card redemption and the
address-book refactor, both ship in 3.8 on Dec 10.

=============== FILE: docs/release-3.8.md ===============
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

=============== FILE: docs/staging-3.8.md ===============
- Build: 3.8.0-rc1 on staging.
- GiftHub sandbox codes: GC-FULL (balance 500), GC-SMALL (balance 7.50),
  GC-ZERO (balance 0), GC-USD (USD card, should be rejected),
  GC-EXPIRED. PIN for all: 1234.
- Migrated test users: `legacy-12` (12 saved addresses, no default set),
  `legacy-cjk` (Japanese address in kanji), `legacy-po` (PO box only),
  `legacy-none` (no saved addresses).
- Network throttling and the GiftHub "slow response" sandbox mode are
  available.
