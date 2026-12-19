from behave import given, then

from shop.cart import Cart


@given('an empty cart')
def step_empty_cart(context):
    context.cart = Cart()


@given('the cart contains {sku}')
def step_cart_contains(context, sku):
    context.cart.add(sku)


@then('the number of cart lines is {count:d}')
def step_line_count(context, count):
    assert len(context.cart.lines) == count, context.cart.lines


@then('the cart total is {amount:f}')
def step_total(context, amount):
    assert context.cart.total() == amount, context.cart.total()
