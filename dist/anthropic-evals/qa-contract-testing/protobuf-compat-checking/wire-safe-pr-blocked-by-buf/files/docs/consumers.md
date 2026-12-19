# Who consumes acme.orders.v1

- Internal gRPC services (fulfilment, billing): generate stubs from the
  published module, pinned per release.
- Partner REST API: about 30 partners call `/v1/orders` through grpc-gateway
  (`gateway/orders.http.yaml`), which serialises these messages as JSON.
