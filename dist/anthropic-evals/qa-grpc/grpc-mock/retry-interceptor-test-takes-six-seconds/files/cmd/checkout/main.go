package main

import (
	"log"
	"time"

	"google.golang.org/grpc"
	"google.golang.org/grpc/credentials/insecure"

	"github.com/acme/shop/internal/grpcx"
)

func dialPayments(addr string) *grpc.ClientConn {
	conn, err := grpc.NewClient(addr,
		grpc.WithTransportCredentials(insecure.NewCredentials()), // mesh sidecar terminates mTLS
		grpc.WithChainUnaryInterceptor(grpcx.RetryUnary(4, 200*time.Millisecond)),
	)
	if err != nil {
		log.Fatalf("dial payments: %v", err)
	}
	return conn
}
