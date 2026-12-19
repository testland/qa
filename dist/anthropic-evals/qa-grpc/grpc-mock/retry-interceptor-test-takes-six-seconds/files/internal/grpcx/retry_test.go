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
