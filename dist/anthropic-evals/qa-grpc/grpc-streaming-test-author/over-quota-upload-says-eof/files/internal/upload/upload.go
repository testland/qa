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
