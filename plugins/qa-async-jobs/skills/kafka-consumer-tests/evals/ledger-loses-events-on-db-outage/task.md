# Ledger lost settled payments during the Postgres failover

## Problem Description

During Monday's Postgres failover the ledger consumer could not write for about 40
seconds. It did what it was designed to do: log "apply failed", return the error,
and get restarted by the supervisor. But 41 payments settled in that window never
reached the ledger, and nothing upstream re-sent them. The notes are in
`docs/incident-2026-12-08.md`.

The design assumption (see the comment on `Run`) is that a payment whose `Apply`
fails is read again after the restart. Make that true, and add an integration test
that reproduces the outage: `Apply` fails for an event, the consumer stops, a
restarted consumer applies that event.

## Output Specification

Fix `internal/ledger/consumer.go` and add the test to
`internal/ledger/consumer_test.go`, next to the existing one. The tests use
Testcontainers, as the existing test does.

## Input Files

Extract the following files before beginning.

=============== FILE: go.mod ===============
module example.test/ledger

go 1.23

require (
	github.com/segmentio/kafka-go v0.4.49
	github.com/stretchr/testify v1.10.0
	github.com/testcontainers/testcontainers-go/modules/kafka v0.37.0
)

=============== FILE: internal/ledger/consumer.go ===============
package ledger

import (
	"context"
	"encoding/json"
	"log/slog"

	"github.com/segmentio/kafka-go"
)

type Event struct {
	PaymentID   string `json:"paymentId"`
	AccountID   string `json:"accountId"`
	AmountMinor int64  `json:"amountMinor"`
}

type Store interface {
	Apply(ctx context.Context, e Event) error
}

type Consumer struct {
	reader *kafka.Reader
	store  Store
	log    *slog.Logger
}

func NewConsumer(brokers []string, groupID string, store Store, log *slog.Logger) *Consumer {
	r := kafka.NewReader(kafka.ReaderConfig{
		Brokers:  brokers,
		GroupID:  groupID,
		Topic:    "payments.settled",
		MinBytes: 1,
		MaxBytes: 10e6,
	})
	return &Consumer{reader: r, store: store, log: log}
}

// Run consumes until ctx is cancelled or the store fails. On a store failure it
// returns the error; the supervisor restarts the consumer, which then reads the
// failed payment again.
func (c *Consumer) Run(ctx context.Context) error {
	for {
		m, err := c.reader.ReadMessage(ctx)
		if err != nil {
			return err
		}
		var e Event
		if err := json.Unmarshal(m.Value, &e); err != nil {
			c.log.Error("skipping malformed event", "offset", m.Offset, "err", err)
			continue
		}
		if err := c.store.Apply(ctx, e); err != nil {
			c.log.Error("apply failed", "payment", e.PaymentID, "offset", m.Offset, "err", err)
			return err
		}
	}
}

func (c *Consumer) Close() error { return c.reader.Close() }

=============== FILE: internal/ledger/consumer_test.go ===============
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

=============== FILE: docs/incident-2026-12-08.md ===============
# Ledger missing 41 settled payments (2026-12-08)

- 03:12:04 primary Postgres failed over; `Store.Apply` returned "connection refused" for ~40 s.
- The ledger consumer logged "apply failed" and exited; the supervisor restarted it
  within 2 s each time (19 restarts).
- 41 payments settled in that window are missing from the ledger. Each appears exactly
  once in the logs, in an "apply failed" line, and never again.
- Payments settled after 03:12:45 are all in the ledger.
