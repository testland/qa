package ledger

import (
	"context"
	"encoding/json"
	"log/slog"
	"sync"
	"testing"
	"time"

	"github.com/segmentio/kafka-go"
	"github.com/stretchr/testify/require"
	tckafka "github.com/testcontainers/testcontainers-go/modules/kafka"
)

type memStore struct {
	mu      sync.Mutex
	applied []Event
}

func (s *memStore) Apply(_ context.Context, e Event) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	s.applied = append(s.applied, e)
	return nil
}

func (s *memStore) Applied() []Event {
	s.mu.Lock()
	defer s.mu.Unlock()
	return append([]Event(nil), s.applied...)
}

func startKafka(t *testing.T) string {
	t.Helper()
	ctx := context.Background()
	kc, err := tckafka.Run(ctx, "confluentinc/confluent-local:7.5.0", tckafka.WithClusterID("ledger-test"))
	require.NoError(t, err)
	t.Cleanup(func() { _ = kc.Terminate(ctx) })
	brokers, err := kc.Brokers(ctx)
	require.NoError(t, err)
	return brokers[0]
}

func produce(t *testing.T, broker string, events ...Event) {
	t.Helper()
	w := &kafka.Writer{Addr: kafka.TCP(broker), Topic: "payments.settled", AllowAutoTopicCreation: true}
	defer w.Close()
	for _, e := range events {
		b, err := json.Marshal(e)
		require.NoError(t, err)
		require.NoError(t, w.WriteMessages(context.Background(), kafka.Message{Key: []byte(e.PaymentID), Value: b}))
	}
}

func TestAppliesSettledPayment(t *testing.T) {
	broker := startKafka(t)
	produce(t, broker, Event{PaymentID: "pay_1", AccountID: "acc_1", AmountMinor: 2500})

	store := &memStore{}
	c := NewConsumer([]string{broker}, "ledger-applies", store, slog.Default())
	defer c.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	go func() { _ = c.Run(ctx) }()

	require.Eventually(t, func() bool { return len(store.Applied()) == 1 }, 25*time.Second, 100*time.Millisecond)
	require.Equal(t, "pay_1", store.Applied()[0].PaymentID)
}
