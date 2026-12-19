from testkit.api import ApiClient
from testkit.browser import launch_browser


def before_all(context):
    context.api_base = context.config.userdata.get("api_base", "http://localhost:8000")
    context.web_base = context.config.userdata.get("web_base", "http://localhost:3000")


def before_scenario(context, scenario):
    context.api = ApiClient(context.api_base)
    context.browser = launch_browser(headless=True)


def after_scenario(context, scenario):
    context.browser.quit()
    context.api.close()
