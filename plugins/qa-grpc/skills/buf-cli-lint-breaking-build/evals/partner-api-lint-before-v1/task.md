# Get the partner payouts API repo ready before we freeze v1

## Problem Description

On 15 January we publish v1 of the partner payouts API and hand generated
SDKs (Java and TypeScript) to three partners. After that date the schema is a
contract: partners compile against it and we will not be able to change names
without breaking their builds.

The repo was bootstrapped quickly. CI runs `buf lint` and it is green. There is
no breaking-change check yet. Nothing has been published and no partner has
the protos yet, so anything we want to change about the schema is still free
until the freeze.

I want this repo set up the way it should be on day one of a public API, so
that after 15 January CI keeps us honest without anyone having to remember to
check.

## Output Specification

- Update `buf.yaml` and `.github/workflows/proto.yml`.
- Change `proto/acme/payouts/v1/payouts.proto` if the setup you choose
  requires it. Message field numbers must not change (generated fixtures in
  the SDK repos already use them); anything else is still open.
- Add `docs/before-v1.md`: what you changed and why it has to happen before
  the freeze rather than after.

## Input Files

Extract the following files before beginning.

=============== FILE: buf.yaml ===============
version: v2
modules:
  - path: proto
lint:
  use:
    - MINIMAL

=============== FILE: .github/workflows/proto.yml ===============
name: proto

on:
  pull_request:
    paths:
      - "proto/**"
      - "buf.yaml"

jobs:
  buf:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: bufbuild/buf-action@v1
        with:
          setup_only: true
      - run: buf build
      - run: buf lint

=============== FILE: proto/acme/payouts/v1/payouts.proto ===============
syntax = "proto3";

package acme.payouts.v1;

import "google/protobuf/timestamp.proto";

service Payouts {
  rpc GetPayout(PayoutId) returns (Payout);
  rpc ListPayouts(ListPayoutsRequest) returns (ListPayoutsResponse);
  rpc CancelPayout(PayoutId) returns (Payout);
}

enum PayoutState {
  PENDING = 0;
  IN_TRANSIT = 1;
  PAID = 2;
  FAILED = 3;
}

message PayoutId {
  string payoutId = 1;
}

message Payout {
  string payoutId = 1;
  string merchantId = 2;
  int64 amount_minor_units = 3;
  string currency_code = 4;
  PayoutState state = 5;
  google.protobuf.Timestamp arrival_date = 6;
}

message ListPayoutsRequest {
  string merchantId = 1;
  int32 page_size = 2;
  string page_token = 3;
}

message ListPayoutsResponse {
  repeated Payout payouts = 1;
  string next_page_token = 2;
}
