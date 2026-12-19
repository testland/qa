# buf blocks renaming a field that has never been released

## Problem Description

PR #517 renames `Cart.promo_code` to `coupon_code`. `promo_code` was added on
main by #512 four days ago; it has never been in a release. The next release,
3.5.0, is cut on 22 December, and production is still on 3.4.0. Nobody outside
this team has ever seen the field.

`buf breaking` fails #517 anyway (`ci/pr-517-buf.log`). This happens most
release cycles - something lands on main, we change our minds before the
release, and the check behaves as if customers already had it.

Please add an exception for `promo_code` so #517 can merge, and if there's a
better way to stop this happening every cycle, do that instead and explain it.

## Output Specification

- Change `buf.yaml` and/or `.github/workflows/buf.yml` as your answer requires.
- Write `docs/buf-baseline.md` for the team: what the check compares against
  now, what it still catches, and what happens to #517.

## Input Files

Extract the following files before beginning.

=============== FILE: buf.yaml ===============
version: v2
modules:
  - path: proto
breaking:
  use:
    - FILE

=============== FILE: .github/workflows/buf.yml ===============
name: buf
on:
  pull_request:
    paths:
      - 'proto/**'
      - 'buf.yaml'

jobs:
  breaking:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - run: npm install --global @bufbuild/buf
      - run: buf breaking --against '.git#branch=main'

=============== FILE: proto/acme/checkout/v1/cart.proto ===============
syntax = "proto3";

package acme.checkout.v1;

message CartItem {
  string sku = 1;
  int32 quantity = 2;
  int64 unit_price_cents = 3;
}

message Cart {
  string id = 1;
  string customer_id = 2;
  repeated CartItem items = 3;
  int64 subtotal_cents = 4;
  string currency = 5;
  string coupon_code = 6;
}

=============== FILE: ci/pr-517-buf.log ===============
$ buf breaking --against '.git#branch=main'
proto/acme/checkout/v1/cart.proto:17:3:Field "6" with name "coupon_code" on message "Cart" changed option "json_name" from "promoCode" to "couponCode".
proto/acme/checkout/v1/cart.proto:17:10:Field "6" on message "Cart" changed name from "promo_code" to "coupon_code".
Error: Process completed with exit code 100.

=============== FILE: docs/releases.md ===============
# Releases

Releases are cut from main and tagged `vMAJOR.MINOR.PATCH`; production runs
the latest tag. Generated clients are published to consumers from each tag.

| tag     | date       | notes                                  |
|---------|------------|----------------------------------------|
| v3.3.0  | 2026-10-29 |                                        |
| v3.4.0  | 2026-11-26 | in production                          |
| (next)  | 2026-12-22 | 3.5.0 - main currently has #512 on top |
