import pytest
from selenium import webdriver


@pytest.fixture
def driver():
    drv = webdriver.Chrome()
    drv.get("https://portal.staging.example.test/login")
    yield drv
    drv.quit()
