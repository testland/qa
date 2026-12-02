from pages.login_page import LoginPage


def test_dashboard_shows_current_balance(driver):
    dashboard = LoginPage(driver).sign_in("partner@example.test", "s3cret-pass")
    dashboard.assert_balance("€1,240.00")
