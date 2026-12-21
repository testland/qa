# Cover the PURGE handler properly before the invalidation service goes live

## Problem Description

Next Tuesday the new invalidation service starts sending `PURGE` requests to
our Varnish tier whenever a product changes. It runs in the `10.20.4.0/24`
subnet. Until now purges were only ever sent by hand from the Varnish hosts.

The purge handler in `vcl/main.vcl` has one test, and it only checks the happy
path from localhost. Before we rely on it I want the handler covered properly:
who can purge, who cannot, and that a purge really removes the object. Traffic
reaches Varnish through HAProxy; its config and the varnishd unit are in
`deploy/`, and the address plan is in `docs/network.md`.

If you find something wrong with the handler or the way it is deployed, fix it
and tell me.

## Output Specification

- VTC files under `tests/vcl/` covering the purge handler. CI runs
  `varnishtest -j 4 tests/vcl/*.vtc` in the `varnish:7.6` image.
- Any changes needed in `vcl/` or `deploy/`.
- `docs/purge-review.md`: what you checked, what you found, what you changed.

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
acl purgers {
  "localhost";
  "10.20.0.0"/16;   # internal network
}

sub vcl_recv {
  if (req.method == "PURGE") {
    if (client.ip !~ purgers) {
      return (synth(403, "Forbidden"));
    }
    return (purge);
  }
}

sub vcl_purge {
  return (synth(200, "Purged"));
}

=============== FILE: tests/vcl/purge.vtc ===============
varnishtest "PURGE from localhost removes the object"

server s1 {
  rxreq
  txresp -body "v1"
  rxreq
  txresp -body "v2"
} -start

varnish v1 -vcl+backend {
  include "${testdir}/../../vcl/main.vcl";
} -start

client c1 {
  txreq -url "/p/42"
  rxresp
  expect resp.body == "v1"

  txreq -url "/p/42" -method "PURGE"
  rxresp
  expect resp.status == 200

  txreq -url "/p/42"
  rxresp
  expect resp.body == "v2"
} -run

=============== FILE: deploy/varnish.service ===============
[Unit]
Description=Varnish Cache
After=network.target

[Service]
ExecStart=/usr/sbin/varnishd -F -a :6081 -T localhost:6082 \
  -f /etc/varnish/default.vcl -s malloc,4G
Restart=always

[Install]
WantedBy=multi-user.target

=============== FILE: deploy/haproxy.cfg ===============
global
  maxconn 20000

defaults
  mode http
  timeout connect 5s
  timeout client  30s
  timeout server  30s

frontend public
  bind :443 ssl crt /etc/haproxy/certs/site.pem
  default_backend varnish

backend varnish
  balance uri
  server varnish1 10.20.2.11:6081 check
  server varnish2 10.20.2.12:6081 check

=============== FILE: docs/network.md ===============
# Address plan (production VPC 10.20.0.0/16)

| Subnet | What lives there |
|---|---|
| 10.20.1.0/24 | HAProxy (public TLS termination), 3 hosts |
| 10.20.2.0/24 | Varnish |
| 10.20.3.0/24 | App servers |
| 10.20.4.0/24 | Invalidation service |

All public traffic enters through HAProxy on :443.
