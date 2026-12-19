import os

from twilio.base.exceptions import TwilioRestException
from twilio.rest import Client


class SmsError(Exception):
    pass


class UnreachableNumber(SmsError):
    """Shown as 'We can't text that number' on the login page."""


class OptedOut(SmsError):
    """Shown as 'You've turned off texts from us; reply START to turn them on'."""


class RegionNotEnabled(SmsError):
    """Shown as 'Text login isn't available in your country yet'."""


def make_client():
    return Client(os.environ["TWILIO_ACCOUNT_SID"], os.environ["TWILIO_AUTH_TOKEN"])


def send_code(client, to, code):
    try:
        message = client.messages.create(
            messaging_service_sid=os.environ["TWILIO_MESSAGING_SERVICE_SID"],
            to=to,
            body=f"Your Acme login code is {code}",
        )
    except TwilioRestException as exc:
        if exc.code in (21211, 21612):
            raise UnreachableNumber(to) from exc
        if exc.code == 21610:
            raise OptedOut(to) from exc
        if exc.code == 21408:
            raise RegionNotEnabled(to) from exc
        raise
    return message.sid
