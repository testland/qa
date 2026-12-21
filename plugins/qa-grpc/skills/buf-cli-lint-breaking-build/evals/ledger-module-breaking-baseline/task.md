# Add breaking-change detection to the proto workflow for billing and ledger

## Problem Description

Our proto workflow compiles and lints the two proto modules in this monorepo,
`services/billing/proto` and `services/ledger/proto`, but nothing stops a PR
from breaking a message that another service already depends on. Billing has
started calling ledger, so this matters now.

Each module has its own `buf.yaml` and the workflow runs buf from inside the
module directory through a matrix. We want to keep that shape: the two teams
own their modules separately.

The ledger module was set up in a hurry two sprints ago by copying a config
from an older repo. Its protos are on `main` already and billing reads them.
While you are in there, bring ledger's buf setup in line with how we want a
proto module configured from now on (billing is the reference).

## Output Specification

- Update `.github/workflows/proto.yml` so every PR that touches either module
  also fails when the module's schema breaks compatibility with what is on
  `main`. Keep the per-module matrix and the per-module working directory.
- Update `services/ledger/proto/buf.yaml` as needed.
- Add a short `docs/proto-ci.md` explaining what the breaking step compares
  against and how.

## Input Files

Extract the following files before beginning.

=============== FILE: .github/workflows/proto.yml ===============
name: proto

on:
  pull_request:
    paths:
      - "services/*/proto/**"

jobs:
  buf:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        module: [billing, ledger]
    defaults:
      run:
        working-directory: services/${{ matrix.module }}/proto
    steps:
      - uses: actions/checkout@v5
      - uses: bufbuild/buf-action@v1
        with:
          setup_only: true
      - run: buf build
      - run: buf lint

=============== FILE: services/billing/proto/buf.yaml ===============
version: v2
modules:
  - path: .
lint:
  use:
    - STANDARD
breaking:
  use:
    - FILE

=============== FILE: services/ledger/proto/buf.yaml ===============
version: v2
modules:
  - path: .
# copied from the payments-legacy repo
lint:
  use:
    - MINIMAL
breaking:
  use:
    - FILE

=============== FILE: services/billing/proto/acme/billing/v1/invoice.proto ===============
syntax = "proto3";

package acme.billing.v1;

service InvoiceService {
  rpc GetInvoice(GetInvoiceRequest) returns (GetInvoiceResponse);
}

message Invoice {
  string invoice_id = 1;
  string account_id = 2;
  int64 total_minor_units = 3;
  string currency_code = 4;
}

message GetInvoiceRequest {
  string invoice_id = 1;
}

message GetInvoiceResponse {
  Invoice invoice = 1;
}

=============== FILE: services/ledger/proto/acme/ledger/v1/entry.proto ===============
syntax = "proto3";

package acme.ledger.v1;

service LedgerService {
  rpc PostEntry(PostEntryRequest) returns (PostEntryResponse);
  rpc GetBalance(GetBalanceRequest) returns (GetBalanceResponse);
}

enum EntryKind {
  ENTRY_KIND_UNSPECIFIED = 0;
  ENTRY_KIND_DEBIT = 1;
  ENTRY_KIND_CREDIT = 2;
}

message Entry {
  string entry_id = 1;
  string account_id = 2;
  EntryKind kind = 3;
  int64 amount_minor_units = 4;
  string currency_code = 5;
}

message PostEntryRequest {
  Entry entry = 1;
}

message PostEntryResponse {
  Entry entry = 1;
}

message GetBalanceRequest {
  string account_id = 1;
}

message GetBalanceResponse {
  int64 balance_minor_units = 1;
  string currency_code = 2;
}
