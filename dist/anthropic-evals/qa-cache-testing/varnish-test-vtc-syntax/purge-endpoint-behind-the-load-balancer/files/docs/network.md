# Address plan (production VPC 10.20.0.0/16)

| Subnet | What lives there |
|---|---|
| 10.20.1.0/24 | HAProxy (public TLS termination), 3 hosts |
| 10.20.2.0/24 | Varnish |
| 10.20.3.0/24 | App servers |
| 10.20.4.0/24 | Invalidation service |

All public traffic enters through HAProxy on :443.
