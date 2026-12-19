from behave import given, when, then


@given('the shop home page is open')
def step_home_open(context):
    context.page = context.browser.new_page()
    context.page.goto(context.web_base)


@given('the customer "{username}" is signed in on the site')
def step_signed_in_on_site(context, username):
    context.page = context.browser.new_page()
    context.page.sign_in(context.web_base, username)


@when('the visitor adds "{sku}" to the basket')
def step_visitor_adds(context, sku):
    context.page.add_to_basket(sku)


@when('the customer goes to checkout')
def step_checkout(context):
    context.page.click_text("Checkout")


@when('the customer opens the profile page')
def step_profile(context):
    context.page.goto(context.web_base + "/account/profile")


@then('the basket shows a total of "{total}"')
def step_basket_total(context, total):
    assert context.page.text_of("basket-total") == total


@then('the payment step is shown')
def step_payment_shown(context):
    assert context.page.is_visible("payment-step")


@then('the page shows "{text}"')
def step_page_shows(context, text):
    assert text in context.page.body_text()
