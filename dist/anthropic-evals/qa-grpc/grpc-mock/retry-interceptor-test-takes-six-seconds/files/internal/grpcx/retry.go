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
