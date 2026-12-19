import pytest
from selenium import webdriver

OPTIONS = {
    "chrome": webdriver.ChromeOptions,
    "firefox": webdriver.FirefoxOptions,
}


def pytest_addoption(parser):
    parser.addoption("--browser", default="chrome", choices=sorted(OPTIONS))


@pytest.fixture
def driver(request):
    options = OPTIONS[request.config.getoption("--browser")]()
    drv = webdriver.Remote(command_executor="http://localhost:4444", options=options)
    yield drv
    drv.quit()
