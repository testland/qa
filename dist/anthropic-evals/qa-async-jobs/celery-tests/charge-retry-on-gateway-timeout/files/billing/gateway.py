import os

import httpx


class GatewayTimeout(Exception):
    pass


class CardDeclined(Exception):
    pass


def charge(customer_token, amount_cents, idempotency_key):
    try:
        resp = httpx.post(
            f"{os.environ['GATEWAY_URL']}/charges",
            json={"customer": customer_token, "amount": amount_cents},
            headers={"Idempotency-Key": idempotency_key},
            timeout=10,
        )
    except httpx.TimeoutException as exc:
        raise GatewayTimeout(str(exc)) from exc
    if resp.status_code == 402:
        raise CardDeclined(resp.json()["reason"])
    resp.raise_for_status()
    return resp.json()
