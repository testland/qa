from behave import given, when, then


@given('a customer account "{username}"')
def step_account(context, username):
    context.customer = context.api.ensure_customer(username)


@when('the customer places an order for "{sku}"')
def step_place_order(context, sku):
    context.response = context.api.post("/orders", {"sku": sku, "customer": context.customer.id})


@when('a password reset is requested for "{username}"')
def step_reset(context, username):
    context.response = context.api.post("/password-resets", {"username": username})


@then('the response status is {status:d}')
def step_status(context, status):
    assert context.response.status == status, context.response


@then('the response contains an order number')
def step_order_number(context):
    assert context.response.json.get("orderNumber")
