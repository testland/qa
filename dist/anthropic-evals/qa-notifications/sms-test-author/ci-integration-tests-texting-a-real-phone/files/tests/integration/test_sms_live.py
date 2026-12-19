import os

from app.sms import make_client, send_code


def test_login_code_is_sent():
    sid = send_code(make_client(), os.environ["QA_PHONE"], "482913")
    assert sid.startswith("SM")
