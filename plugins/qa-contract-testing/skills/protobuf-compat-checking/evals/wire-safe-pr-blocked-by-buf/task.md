# buf blocks a PR where every change is wire-compatible

## Problem Description

PR #645 tidies `acme.orders.v1`:

1. `LineItem` moves out of `order.proto` into its own `line_item.proto`
   (same package, same fields).
2. `legacy_ref` (field 6) is removed; per our proto style guide its number and
   name are reserved.
3. `customer_id` is renamed `buyer_id` to match the rest of the platform. Same
   field number (3), same type.

None of that changes a single byte on the wire, but `buf breaking` fails the
PR on all three (`ci/pr-645-buf.log`). The `FILE` category we use is far too
strict for us: our gRPC consumers generate their own stubs from the published
module and pin versions, so the only thing we owe them is wire compatibility.

Switch the breaking check to the right category so that this kind of tidy-up
stops failing, and #645 can merge.

## Output Specification

- Update `buf.yaml`.
- Write `docs/breaking-policy.md`: which category we use and why, what it
  still catches, and what happens to #645.

## Input Files

Extract the following files before beginning.

=============== FILE: buf.yaml ===============
version: v2
modules:
  - path: proto
breaking:
  use:
    - FILE

=============== FILE: proto/acme/orders/v1/order.proto ===============
syntax = "proto3";

package acme.orders.v1;

import "acme/orders/v1/line_item.proto";

message Order {
  reserved 6;
  reserved "legacy_ref";

  string id = 1;
  string status = 2;
  string buyer_id = 3;
  repeated LineItem lines = 4;
  int64 total_cents = 5;
}

=============== FILE: proto/acme/orders/v1/line_item.proto ===============
syntax = "proto3";

package acme.orders.v1;

message LineItem {
  string sku = 1;
  int32 qty = 2;
  int64 unit_price_cents = 3;
}

=============== FILE: ci/order.proto.main ===============
syntax = "proto3";

package acme.orders.v1;

message LineItem {
  string sku = 1;
  int32 qty = 2;
  int64 unit_price_cents = 3;
}

message Order {
  string id = 1;
  string status = 2;
  string customer_id = 3;
  repeated LineItem lines = 4;
  int64 total_cents = 5;
  string legacy_ref = 6;
}

=============== FILE: ci/pr-645-buf.log ===============
$ buf breaking --against '.git#branch=main'
proto/acme/orders/v1/order.proto:1:1:Previously present message "LineItem" was deleted from file.
proto/acme/orders/v1/order.proto:7:1:Previously present field "6" with name "legacy_ref" on message "Order" was deleted.
proto/acme/orders/v1/order.proto:13:3:Field "3" with name "buyer_id" on message "Order" changed option "json_name" from "customerId" to "buyerId".
proto/acme/orders/v1/order.proto:13:10:Field "3" on message "Order" changed name from "customer_id" to "buyer_id".
Error: Process completed with exit code 100.

=============== FILE: gateway/orders.http.yaml ===============
# grpc-gateway HTTP mapping for the partner REST API (JSON via protojson).
type: google.api.Service
config_version: 3
http:
  rules:
    - selector: acme.orders.v1.OrderService.GetOrder
      get: /v1/orders/{id}
    - selector: acme.orders.v1.OrderService.ListOrders
      get: /v1/orders

=============== FILE: docs/consumers.md ===============
# Who consumes acme.orders.v1

- Internal gRPC services (fulfilment, billing): generate stubs from the
  published module, pinned per release.
- Partner REST API: about 30 partners call `/v1/orders` through grpc-gateway
  (`gateway/orders.http.yaml`), which serialises these messages as JSON.
