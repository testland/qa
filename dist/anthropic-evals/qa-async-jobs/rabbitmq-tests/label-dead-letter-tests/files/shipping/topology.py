def declare_topology(channel):
    """Declared by the consumer on start-up in every environment."""
    channel.exchange_declare(exchange="shipping", exchange_type="direct", durable=True)
    channel.exchange_declare(exchange="shipping.dlx", exchange_type="direct", durable=True)
    channel.queue_declare(
        queue="labels",
        durable=True,
        arguments={
            "x-queue-type": "quorum",
            "x-dead-letter-exchange": "shipping.dlx",
            "x-dead-letter-routing-key": "labels.dead",
            "x-delivery-limit": 5,
        },
    )
    channel.queue_bind(queue="labels", exchange="shipping", routing_key="label.requested")
    channel.queue_declare(queue="labels.dead", durable=True, arguments={"x-queue-type": "quorum"})
    channel.queue_bind(queue="labels.dead", exchange="shipping.dlx", routing_key="labels.dead")
