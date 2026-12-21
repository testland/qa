# Over-quota uploads fail with "send chunk: EOF" instead of the quota message

## Problem Description

`filecli upload` streams a file to `FilesService.Upload` in 64 KiB chunks.
When a user is over their storage quota the server stops reading and ends the
call with RESOURCE_EXHAUSTED, and the CLI is supposed to print "Storage quota
exceeded, free up space or upgrade your plan". Instead users see:

```
upload failed: send chunk: EOF
```

The only test for the upload client is a gomock test of the happy path, and
it passes. I want the client fixed and the Upload call properly covered: how
it can succeed and the ways it can end early, from either side.

There is no Go toolchain in this sandbox, so you won't be able to run the
tests; CI runs `go test ./... -race -count=1`. `google.golang.org/grpc`
(including `test/bufconn`) and `go.uber.org/mock` are already in `go.mod`.

## Output Specification

- Fix `internal/upload/upload.go`.
- Replace `internal/upload/upload_test.go` with the new tests.
- Leave `cmd/filecli/main.go` and the proto unchanged.

## Input Files

Extract the following files before beginning.

=============== FILE: proto/acme/files/v1/files.proto ===============
syntax = "proto3";

package acme.files.v1;

option go_package = "github.com/acme/files/gen/go/acme/files/v1;filesv1";

service FilesService {
  rpc Upload(stream UploadRequest) returns (UploadResponse);
}

message UploadRequest {
  string name = 1;  // set on the first message only
  bytes data = 2;
}

message UploadResponse {
  string file_id = 1;
  int64 size_bytes = 2;
}

=============== FILE: internal/upload/upload.go ===============
package upload

import (
	"context"
	"errors"
	"fmt"
	"io"

	filesv1 "github.com/acme/files/gen/go/acme/files/v1"
)

const chunkSize = 64 * 1024

// File streams r to the server and returns the stored file's metadata.
func File(ctx context.Context, client filesv1.FilesServiceClient, name string, r io.Reader) (*filesv1.UploadResponse, error) {
	stream, err := client.Upload(ctx)
	if err != nil {
		return nil, fmt.Errorf("open upload: %w", err)
	}
	buf := make([]byte, chunkSize)
	first := true
	for {
		n, readErr := r.Read(buf)
		if n > 0 {
			req := &filesv1.UploadRequest{Data: buf[:n]}
			if first {
				req.Name = name
				first = false
			}
			if err := stream.Send(req); err != nil {
				return nil, fmt.Errorf("send chunk: %w", err)
			}
		}
		if errors.Is(readErr, io.EOF) {
			break
		}
		if readErr != nil {
			return nil, fmt.Errorf("read: %w", readErr)
		}
	}
	return stream.CloseAndRecv()
}

=============== FILE: internal/upload/upload_test.go ===============
package upload

import (
	"bytes"
	"context"
	"testing"

	"go.uber.org/mock/gomock"

	filesv1 "github.com/acme/files/gen/go/acme/files/v1"
	"github.com/acme/files/internal/mocks"
)

func TestFile_HappyPath(t *testing.T) {
	ctrl := gomock.NewController(t)
	client := mocks.NewMockFilesServiceClient(ctrl)
	stream := mocks.NewMockFilesService_UploadClient(ctrl)

	client.EXPECT().Upload(gomock.Any()).Return(stream, nil)
	stream.EXPECT().Send(gomock.Any()).Return(nil).Times(2)
	stream.EXPECT().CloseAndRecv().Return(&filesv1.UploadResponse{FileId: "f-1", SizeBytes: 70000}, nil)

	resp, err := File(context.Background(), client, "a.bin", bytes.NewReader(make([]byte, 70000)))
	if err != nil {
		t.Fatal(err)
	}
	if resp.SizeBytes != 70000 {
		t.Fatalf("size = %d", resp.SizeBytes)
	}
}

=============== FILE: cmd/filecli/main.go ===============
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
