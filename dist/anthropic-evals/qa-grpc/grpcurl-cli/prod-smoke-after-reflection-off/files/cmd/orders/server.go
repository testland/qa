package main

import (
	"google.golang.org/grpc"
	"google.golang.org/grpc/health"
	healthpb "google.golang.org/grpc/health/grpc_health_v1"
	"google.golang.org/grpc/reflection"

	ordersv1 "github.com/acme/orders/gen/go/acme/orders/v1"
)

func newServer(cfg Config, svc ordersv1.OrderServiceServer, opts ...grpc.ServerOption) *grpc.Server {
	s := grpc.NewServer(opts...)
	ordersv1.RegisterOrderServiceServer(s, svc)

	hs := health.NewServer()
	hs.SetServingStatus("acme.orders.v1.OrderService", healthpb.HealthCheckResponse_SERVING)
	healthpb.RegisterHealthServer(s, hs)

	// SEC-118: no server reflection in production (schema disclosure).
	if cfg.Env != "production" {
		reflection.Register(s)
	}
	return s
}
