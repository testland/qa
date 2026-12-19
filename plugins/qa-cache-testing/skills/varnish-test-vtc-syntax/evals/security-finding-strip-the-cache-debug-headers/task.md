# Security finding SEC-212: stop exposing cache internals in response headers

## Problem Description

The external pen test flagged that every response from our Varnish tier tells
the world how it was served: `X-Cache`, `X-Cache-Hits`, `X-Varnish` and `Via`.
Finding SEC-212 asks us to stop sending all four to clients. It is rated low,
but it is on the audit list and has to be closed this sprint.

The catch is our VCL test suite. Every test in `tests/vcl/` decides whether
something was cached by reading `X-Cache`, so the moment those headers go, the
suite either fails or has to stop checking caching at all. The caching rules
themselves (cookie stripping and a day's TTL for `/static/`, pass for
`/account`) are the part I actually care about protecting. They broke once
last year and took the origin down.

Please close the finding and leave me with a suite that still proves the
caching rules work.

## Output Specification

- Change the VCL under `vcl/` so none of the four headers reach clients.
- Update or replace the `.vtc` files under `tests/vcl/` so they still verify
  each caching rule and also verify the finding stays closed. CI runs
  `varnishtest -j 4 tests/vcl/*.vtc` in the `varnish:7.6` image; nothing else
  is available there.

## Input Files

Extract the following files before beginning.

=============== FILE: vcl/default.vcl ===============
vcl 4.1;

backend default {
  .host = "app";
  .port = "8080";
}

include "main.vcl";

=============== FILE: vcl/main.vcl ===============
sub vcl_recv {
  if (req.url ~ "^/static/") {
    unset req.http.Cookie;
  }
  if (req.url ~ "^/account") {
    return (pass);
  }
}

sub vcl_backend_response {
  if (bereq.url ~ "^/static/") {
    unset beresp.http.Set-Cookie;
    set beresp.ttl = 1d;
  }
}

sub vcl_deliver {
  if (obj.hits > 0) {
    set resp.http.X-Cache = "HIT";
  } else {
    set resp.http.X-Cache = "MISS";
  }
  set resp.http.X-Cache-Hits = obj.hits;
}

=============== FILE: tests/vcl/static_cached.vtc ===============
varnishtest "static assets are cached"

server s1 {
  rxreq
  txresp -hdr "Content-Type: text/css" -body "body{}"
} -start

varnish v1 -vcl+backend {
  include "${testdir}/../../vcl/main.vcl";
} -start

client c1 {
  txreq -url "/static/app.css"
  rxresp
  expect resp.http.X-Cache == "MISS"

  txreq -url "/static/app.css"
  rxresp
  expect resp.http.X-Cache == "HIT"
} -run

=============== FILE: tests/vcl/static_cookie.vtc ===============
varnishtest "cookies do not stop static assets being cached"

server s1 {
  rxreq
  expect req.http.Cookie == <undef>
  txresp -hdr "Set-Cookie: sid=abc" -body "x"
} -start

varnish v1 -vcl+backend {
  include "${testdir}/../../vcl/main.vcl";
} -start

client c1 {
  txreq -url "/static/logo.svg" -hdr "Cookie: _ga=GA1.2.3"
  rxresp
  expect resp.http.Set-Cookie == <undef>

  txreq -url "/static/logo.svg" -hdr "Cookie: _ga=GA1.9.9"
  rxresp
  expect resp.http.X-Cache == "HIT"
} -run

=============== FILE: tests/vcl/account_pass.vtc ===============
varnishtest "account pages are never cached"

server s1 {
  rxreq
  txresp -body "alice"
  rxreq
  txresp -body "alice"
} -start

varnish v1 -vcl+backend {
  include "${testdir}/../../vcl/main.vcl";
} -start

client c1 {
  txreq -url "/account"
  rxresp
  expect resp.http.X-Cache == "MISS"

  txreq -url "/account"
  rxresp
  expect resp.http.X-Cache == "MISS"
} -run
