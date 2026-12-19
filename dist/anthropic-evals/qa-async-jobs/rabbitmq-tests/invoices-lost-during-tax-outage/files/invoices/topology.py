def declare_topology(channel):
    channel.exchange_declare(exchange="invoices.dlx", exchange_type="direct", durable=True)
    channel.queue_declare(queue="invoices.issue.dead", durable=True, arguments={"x-queue-type": "quorum"})
    channel.queue_bind(queue="invoices.issue.dead", exchange="invoices.dlx", routing_key="invoices.issue")
    channel.queue_declare(
        queue="invoices.issue",
        durable=True,
        arguments={
            "x-queue-type": "quorum",
            "x-dead-letter-exchange": "invoices.dlx",
            "x-dead-letter-routing-key": "invoices.issue",
        },
    )
