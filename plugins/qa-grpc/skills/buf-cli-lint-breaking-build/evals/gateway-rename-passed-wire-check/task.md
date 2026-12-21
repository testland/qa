# Proto gate let a field rename through and the web profile page went blank

## Problem Description

In March we relaxed the breaking-change check in `buf.yaml` because it kept
blocking harmless refactors. Every gRPC client of the profile API lives in this
monorepo and is regenerated in the same commit as the proto change, so the
generated-code breaks it was flagging could never reach anyone.

Last week PR #2214 renamed `Profile.display_name` to `full_name`. The field
number stayed 2, the check passed, everything compiled. After the deploy, the
web account page and the iOS profile screen showed an empty name for every
user until we rolled back. Both of those talk to the REST endpoints generated
from the HTTP annotations; neither is in this repo, and the web bundle is
cached in browsers for days, so they never update in lockstep with us.

The notes from the incident review and the next PR in the queue are below.
PR #2240 is the kind of change the March relaxation was for, and it has to
keep passing.

## Output Specification

- Update `buf.yaml` so the check would have failed #2214 while #2240 still
  passes. Leave the module layout, dependencies and lint settings as they are.
- Write `docs/proto-gate.md` (short): what the check now compares, why #2214
  slipped through before, why #2240 still passes, and what kinds of breakage
  the check still will not catch.

Do not change the `.proto` files.

## Input Files

Extract the following files before beginning.

=============== FILE: buf.yaml ===============
version: v2
modules:
  - path: proto
deps:
  - buf.build/googleapis/googleapis
lint:
  use:
    - STANDARD
breaking:
  # Relaxed from FILE (March). All gRPC clients are in this repo and get
  # regenerated with the proto, and the wire only cares about field numbers.
  use:
    - WIRE

=============== FILE: buf.gen.yaml ===============
version: v2
plugins:
  - remote: buf.build/protocolbuffers/go
    out: gen/go
    opt: paths=source_relative
  - remote: buf.build/grpc/go
    out: gen/go
    opt: paths=source_relative
  - remote: buf.build/grpc-ecosystem/gateway
    out: gen/go
    opt: paths=source_relative
  - remote: buf.build/grpc-ecosystem/openapiv2
    out: gen/openapi

=============== FILE: proto/acme/profile/v1/profile.proto ===============
syntax = "proto3";

package acme.profile.v1;

import "google/api/annotations.proto";

option go_package = "github.com/acme/platform/gen/go/acme/profile/v1;profilev1";

service ProfileService {
  rpc GetProfile(GetProfileRequest) returns (GetProfileResponse) {
    option (google.api.http) = {get: "/v1/profiles/{profile_id}"};
  }
  rpc UpdateProfile(UpdateProfileRequest) returns (UpdateProfileResponse) {
    option (google.api.http) = {
      patch: "/v1/profiles/{profile.profile_id}"
      body: "profile"
    };
  }
}

message Profile {
  string profile_id = 1;
  string full_name = 2; // was display_name until #2214
  string email = 3;
  Address address = 4;
}

message Address {
  string line1 = 1;
  string city = 2;
  string postal_code = 3;
  string country_code = 4;
}

message GetProfileRequest {
  string profile_id = 1;
}

message GetProfileResponse {
  Profile profile = 1;
}

message UpdateProfileRequest {
  Profile profile = 1;
}

message UpdateProfileResponse {
  Profile profile = 1;
}

=============== FILE: docs/incident-2231.md ===============
# INC-2231: blank names on web and iOS profile screens

- Trigger: PR #2214 renamed `Profile.display_name` (field 2) to `full_name`.
- `buf breaking` on the PR: passed.
- Go services, the BFF and the admin tool: fine (regenerated in the PR).
- Web account page and iOS profile screen: name rendered empty; PATCH
  requests from the old web bundle silently stopped updating the name.
- Mitigation: rollback of the deploy. The rename will be redone once the
  gate can tell us what it breaks.
- Action item: fix the proto gate (owner: platform).

=============== FILE: docs/pr-2240.md ===============
# PR #2240: split profile.proto, move generated Go code

1. Move `Address` out of `profile.proto` into a new file
   `proto/acme/profile/v1/address.proto`, same package `acme.profile.v1`,
   same field numbers and names, `profile.proto` imports it.
2. Change `go_package` in both files to
   `github.com/acme/platform/internal/gen/profile/v1;profilev1` so the
   generated code stops being importable from outside the module.

All Go importers are updated in the same PR. No field, message or RPC is
renamed, renumbered or removed.
