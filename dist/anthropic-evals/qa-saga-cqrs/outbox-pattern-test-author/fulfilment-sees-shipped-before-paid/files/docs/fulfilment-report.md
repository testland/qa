# Shipped-before-paid, week of 7 December

- 3-6 orders a day arrive as OrderShipped first, OrderPaid second.
- Affected orders are ones paid and shipped within a couple of seconds of each
  other (warehouse auto-ship for digital items and gift cards).
- The `orders` topic is partitioned by order id; we consume each partition
  with a single consumer, in offset order.
- We see the two events at consecutive offsets in the same partition, just
  the wrong way round.
- Proposal: hold OrderShipped up to 60 s waiting for OrderPaid, then dead-letter.
