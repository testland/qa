from pages.login_page import LoginPage


def test_partner_lands_on_dashboard_after_sign_in(driver):
    dashboard = LoginPage(driver).sign_in("partner@example.test", "s3cret-pass")
    assert dashboard.balance().startswith("€")
