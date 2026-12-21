import base64
import pathlib

import pytest

FIXTURES = pathlib.Path(__file__).parent / "fixtures"


@pytest.fixture
def png_b64():
    return base64.b64encode((FIXTURES / "sample-1200x800.png").read_bytes()).decode()
