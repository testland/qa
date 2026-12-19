# Proper tests for the client retry interceptor before payments starts using it

## Problem Description

`internal/grpcx/retry.go` is our unary client retry interceptor. So far only
the search client uses it. Next sprint checkout wires it into the payments
client, so it needs real coverage first.

Today there is one test. It takes six seconds because it waits through the
real backoff, and our CI runs `go test ./... -race -count=1 -timeout=60s`
across forty packages, so another couple of tests like it would push us over.

Please give the interceptor the coverage you would want before putting it in
front of a payments API, and fix anything the tests turn up. Keep the
constructor usable from `cmd/checkout/main.go` without changing call sites
more than necessary.

There is no Go toolchain in this sandbox, so you won't be able to run the
tests here; CI will.

## Output Specification

- Update `internal/grpcx/retry.go` as needed.
- Replace `internal/grpcx/retry_test.go` with the new tests.
- If the wiring in `cmd/checkout/main.go` has to change, change it.

## Input Files

Extract the following files before beginning.

=============== FILE: internal/grpcx/retry.go ===============
package grpcx

import (
	"context"
	"time"

	"google.golang.org/grpc"
)

// RetryUnary retries a failed unary call up to maxAttempts times in total,
// sleeping base, 2*base, 4*base, ... between attempts.
func RetryUnary(maxAttempts int, base time.Duration) grpc.UnaryClientInterceptor {
	return func(ctx context.Context, method string, req, reply any,
		cc *grpc.ClientConn, invoker grpc.UnaryInvoker, opts ...grpc.CallOption) error {
		var err error
		for attempt := 1; attempt <= maxAttempts; attempt++ {
			err = invoker(ctx, method, req, reply, cc, opts...)
			if err == nil {
				return nil
			}
			if attempt < maxAttempts {
				time.Sleep(base * time.Duration(1<<(attempt-1)))
			}
		}
		return err
	}
}

=============== FILE: internal/grpcx/retry_test.go ===============
package grpcx

import (
	"context"
	"testing"
	"time"

	"google.golang.org/grpc"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

func TestRetryUnary_EventuallySucceeds(t *testing.T) {
	calls := 0
	invoker := func(ctx context.Context, method string, req, reply any,
		cc *grpc.ClientConn, opts ...grpc.CallOption) error {
		calls++
		if calls < 3 {
			return status.Error(codes.Unavailable, "backend restarting")
		}
		return nil
	}

	// slow but fine: 2s + 4s of real backoff
	err := RetryUnary(3, 2*time.Second)(context.Background(), "/search.v1.SearchService/Search",
		nil, nil, nil, invoker)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if calls != 3 {
		t.Fatalf("calls = %d, want 3", calls)
	}
}

=============== FILE: cmd/checkout/main.go ===============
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
