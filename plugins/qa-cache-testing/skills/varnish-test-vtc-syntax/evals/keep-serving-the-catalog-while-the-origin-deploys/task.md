# Catalog returns 503 for about 40 seconds on every origin deploy

## Problem Description

Every time the catalog service deploys, its pods restart and for roughly 40
seconds the backend refuses connections. Varnish passes that straight through
as a 503 on `/api/catalog/*`, and the storefront shows an error page. It
happens several times a day.

The catalog changes rarely. Product's ask: while the origin is unreachable,
keep serving the last good catalog response, for up to six hours if it comes
to that. While the origin is healthy, nobody should see a catalog response more
than five minutes past its freshness, same as today.

The current VCL is in `vcl/catalog.vcl`. We have a VTC suite in `tests/vcl/`
with one test so far.

## Output Specification

- Change `vcl/catalog.vcl` to meet the ask.
- Add VTC tests under `tests/vcl/` that prove the stale copy is served when the
  backend fails and that the existing caching still works. CI runs
  `varnishtest -j 4 tests/vcl/*.vtc` in the `varnish:7.6` image on every pull
  request.

## Input Files

Extract the following files before beginning.

=============== FILE: vcl/catalog.vcl ===============
vcl 4.1;

import std;

backend catalog {
  .host = "catalog";
  .port = "8080";
  .probe = {
    .url = "/healthz";
    .interval = 2s;
    .timeout = 1s;
    .window = 5;
    .threshold = 3;
  }
}

include "catalog_logic.vcl";

=============== FILE: vcl/catalog_logic.vcl ===============
sub vcl_recv {
  if (req.url !~ "^/api/catalog/") {
    return (pass);
  }
}

sub vcl_backend_response {
  if (bereq.url ~ "^/api/catalog/" && !beresp.http.Cache-Control) {
    set beresp.ttl = 10m;
  }
  set beresp.grace = 0s;
}

=============== FILE: tests/vcl/catalog_cached.vtc ===============
varnishtest "catalog responses are cached"

server s1 {
  rxreq
  txresp -hdr "Cache-Control: max-age=600" -body "[1,2,3]"
} -start

varnish v1 -vcl+backend {
  include "${testdir}/../../vcl/catalog_logic.vcl";
} -start

client c1 {
  txreq -url "/api/catalog/featured"
  rxresp
  expect resp.status == 200

  txreq -url "/api/catalog/featured"
  rxresp
  expect resp.body == "[1,2,3]"
} -run

varnish v1 -expect cache_hit == 1

=============== FILE: docs/catalog-origin.md ===============
# Catalog origin

- Responses carry `Cache-Control: max-age=600` (10 minutes); a few older
  endpoints send no Cache-Control, which the VCL maps to 10 minutes.
- Deploys: rolling restart, ~40 s during which connections are refused.
- Health probe: `GET /healthz`, see `vcl/catalog.vcl`.
