from behave import given

from testkit.api import ApiClient

# Logging in costs ~2 s, so keep one signed-in client for the whole run.
_client = None


def signed_in_client(base_url, username):
    global _client
    if _client is None:
        _client = ApiClient(base_url)
        _client.login(username)
    return _client


@given('I am signed in as "{username}"')
def step_signed_in(context, username):
    context.client = signed_in_client(context.api_base, username)
