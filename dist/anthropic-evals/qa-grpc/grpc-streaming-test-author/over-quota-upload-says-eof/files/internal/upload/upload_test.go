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
