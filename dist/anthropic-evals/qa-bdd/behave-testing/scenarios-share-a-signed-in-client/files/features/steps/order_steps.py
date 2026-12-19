from behave import when, then


@when('I add "{sku}" to my cart')
def step_add(context, sku):
    context.client.add_to_cart(sku)


@when('I place the order')
def step_place(context):
    context.response = context.client.place_order()


@then('my cart holds {count:d} item')
@then('my cart holds {count:d} items')
def step_cart_count(context, count):
    items = context.client.cart_items()
    assert len(items) == count, items


@then('the order is rejected with "{reason}"')
def step_rejected(context, reason):
    assert context.response.status == 403, context.response
    assert context.response.json["reason"] == reason, context.response.json
