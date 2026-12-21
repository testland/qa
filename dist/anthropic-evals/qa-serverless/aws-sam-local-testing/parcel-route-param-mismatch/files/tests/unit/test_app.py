import json

from app import handler


def lookup(number):
    event = {"httpMethod": "GET", "pathParameters": {"trackingNumber": number}}
    return handler(event, None)


def test_valid_number_routes_to_hub():
    result = lookup("200000000004")
    assert result["statusCode"] == 200
    assert json.loads(result["body"])["hub"] == "CDG"


def test_bad_check_digit_is_unknown():
    assert lookup("200000000005")["statusCode"] == 404


def test_malformed_number_is_rejected():
    assert lookup("ABC")["statusCode"] == 400
