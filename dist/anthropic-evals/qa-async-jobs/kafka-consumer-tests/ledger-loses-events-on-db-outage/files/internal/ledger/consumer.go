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
