def place_order(payload, publisher, repo):
    order = repo.create(payload)
    try:
        publisher.publish_order_created(order.to_event())
    except Exception:
        repo.mark_unpublished(order.id)
        return {"error": "order saved, publishing will be retried"}, 503
    return {"id": order.id}, 201
