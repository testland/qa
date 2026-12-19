from unittest.mock import patch

from billing.tasks import send_statement


@patch("billing.tasks.mailer.send_statement")
@patch("billing.tasks.statements.render", return_value=b"%PDF-1.7")
def test_renders_and_mails_statement(render, send):
    send_statement("acc_1", "2026-11")

    render.assert_called_once_with("acc_1", "2026-11")
    send.assert_called_once_with("acc_1", "2026-11", b"%PDF-1.7")
