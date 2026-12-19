# GC-41: written before development started; developers fill these in.
from behave import given, then


@given('the member has a gift card worth £{amount:f}')
def step_gift_card(context, amount):
    pass  # TODO GC-41


@then('the gift card balance is £{amount:f}')
def step_gift_card_balance(context, amount):
    pass  # TODO GC-41
