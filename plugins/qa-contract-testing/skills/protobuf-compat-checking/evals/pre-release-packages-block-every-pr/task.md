# Every PR touching our pre-release proto packages fails buf breaking

## Problem Description

Our proto lifecycle (`docs/api-lifecycle.md`) says new APIs start as
`v1alpha1`, move to `v1beta1` once a second team uses them, and only `v1` and
later carry compatibility promises. `buf breaking` doesn't know any of that:
every PR that reshapes `search/v1alpha1` or `loyalty/v1beta1` fails, and
people have started merging with admin overrides, which defeats the point.

PR #640 is the latest (`ci/pr-640-buf.log`). It reworks search paging and
renames the loyalty balance message, which is exactly the kind of change
pre-release packages exist for.

Another team suggested adding `except: [FIELD_NO_DELETE, FIELD_SAME_NAME,
FIELD_SAME_JSON_NAME, MESSAGE_NO_DELETE]` to `buf.yaml` until the alphas
settle. Please make the check stop complaining about pre-release packages for
good, so that #640 and the next ones like it go through.

## Output Specification

- Update `buf.yaml`.
- Write `docs/buf-prerelease.md`: what the check now skips, what it still
  enforces, and what happens to #640.

## Input Files

Extract the following files before beginning.

=============== FILE: buf.yaml ===============
version: v2
modules:
  - path: proto
breaking:
  use:
    - FILE

=============== FILE: docs/api-lifecycle.md ===============
# API lifecycle

- `v1alpha1`: one owning team; anything can change between PRs.
- `v1beta1`: a second team consumes it; changes announced in #api-changes.
- `v1`, `v2`, ...: compatibility promise; breaking changes need a new major.

Current packages: `acme.orders.v1`, `acme.search.v1alpha1`,
`acme.loyalty.v1beta1`. Due in January: `acme.refunds.v1alpha1`,
`acme.catalog.v1alpha1`. Every new API starts at `v1alpha1`.

=============== FILE: proto/acme/orders/v1/order.proto ===============
syntax = "proto3";

package acme.orders.v1;

message Order {
  string id = 1;
  string status = 2;
  int32 total_cents = 3;
  string currency = 4;
}

=============== FILE: proto/acme/search/v1alpha1/search.proto ===============
syntax = "proto3";

package acme.search.v1alpha1;

message SearchRequest {
  string query = 1;
  int32 limit = 2;
  string cursor = 3;
}

=============== FILE: proto/acme/loyalty/v1beta1/loyalty.proto ===============
syntax = "proto3";

package acme.loyalty.v1beta1;

message Balance {
  string customer_id = 1;
  int64 points = 2;
  string tier = 3;
}

=============== FILE: ci/pr-640-buf.log ===============
$ buf breaking --against '.git#branch=main'
proto/acme/loyalty/v1beta1/loyalty.proto:1:1:Previously present message "PointsBalance" was deleted from file.
proto/acme/orders/v1/order.proto:8:3:Field "3" with name "total_cents" on message "Order" changed type from "int64" to "int32".
proto/acme/search/v1alpha1/search.proto:5:1:Previously present field "4" with name "facets" on message "SearchRequest" was deleted.
proto/acme/search/v1alpha1/search.proto:7:3:Field "2" with name "limit" on message "SearchRequest" changed option "json_name" from "pageSize" to "limit".
proto/acme/search/v1alpha1/search.proto:7:9:Field "2" on message "SearchRequest" changed name from "page_size" to "limit".
proto/acme/search/v1alpha1/search.proto:8:3:Field "3" with name "cursor" on message "SearchRequest" changed option "json_name" from "pageToken" to "cursor".
proto/acme/search/v1alpha1/search.proto:8:10:Field "3" on message "SearchRequest" changed name from "page_token" to "cursor".
Error: Process completed with exit code 100.
