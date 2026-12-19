import json

HUBS = {"1": "LEJ", "2": "CDG", "3": "MAD", "4": "WAW"}


def _check_digit_ok(number):
    digits = [int(c) for c in number[:-1]]
    weighted = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(digits))
    return (10 - weighted % 10) % 10 == int(number[-1])


def _response(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body),
    }


def handler(event, context):
    number = event["pathParameters"]["trackingNumber"]
    if not (number.isdigit() and len(number) == 12):
        return _response(400, {"error": "malformed tracking number"})
    if not _check_digit_ok(number):
        return _response(404, {"error": "unknown parcel"})
    return _response(200, {"trackingNumber": number, "hub": HUBS.get(number[0], "HAM")})
