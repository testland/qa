US_LONG_CODE = "+14155550123"  # 10DLC, registered campaign "Delivery updates"


def _send(client, to, body):
    return client.messages.create(from_=US_LONG_CODE, to=to, body=body)


def dispatch_notice(client, to, order_no):
    return _send(client, to, f"Your order {order_no} has left our warehouse.")


def slot_confirmation(client, to, slot):
    return _send(
        client,
        to,
        f"Your delivery is booked for {slot}. Reply YES to confirm or NO to change it.",
    )


def weekly_offers(client, to, offer):
    return _send(client, to, f"This week: {offer}. Reply STOP to opt out.")
