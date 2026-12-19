import pytest
from selenium import webdriver


def pytest_addoption(parser):
    parser.addoption("--grid-url", default="http://localhost:4444")


@pytest.fixture
def driver(request):
    drv = webdriver.Remote(command_executor=request.config.getoption("--grid-url"),
                           options=webdriver.ChromeOptions())
    yield drv
    drv.quit()
