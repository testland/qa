package main

import (
	"fmt"
	"os"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
)

func reportUploadError(err error) {
	switch status.Code(err) {
	case codes.ResourceExhausted:
		fmt.Fprintln(os.Stderr, "Storage quota exceeded, free up space or upgrade your plan")
	case codes.Unauthenticated:
		fmt.Fprintln(os.Stderr, "Please run `filecli login` again")
	default:
		fmt.Fprintf(os.Stderr, "upload failed: %v\n", err)
	}
	os.Exit(1)
}
