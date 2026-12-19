from behave import given, when, then

from shop.testing import Shop


@given('a signed-in member "{member_id}"')
def step_signed_in_member(context, member_id):
    context.shop = Shop()
    context.member = context.shop.sign_in(member_id)


@given('the basket subtotal is £{amount:f}')
def step_subtotal(context, amount):
    context.shop.set_basket_subtotal(context.member, amount)


@given('the delivery charge is £{amount:f}')
def step_delivery(context, amount):
    context.shop.set_delivery_charge(amount)


@when('the member checks out')
def step_checkout(context):
    context.order = context.shop.checkout(context.member)


@then('the order total is £{amount:f}')
def step_order_total(context, amount):
    assert context.order.total == amount, context.order.total
