def declare_topology(channel):
    """Mirror of fulfilment's declaration (owned by the fulfilment team)."""
    channel.exchange_declare(exchange="orders", exchange_type="topic", durable=True)
    channel.queue_declare(queue="fulfilment.orders", durable=True, arguments={"x-queue-type": "quorum"})
    # order events v2: only v2 payloads are routed to fulfilment from 2026-12-09
    channel.queue_bind(queue="fulfilment.orders", exchange="orders", routing_key="order.created.v2")
