from app.segments import count_segments, encoding


def test_short_ascii_is_one_segment():
    assert count_segments("x" * 160) == 1


def test_long_ascii_splits():
    assert count_segments("x" * 320) == 2


def test_emoji_forces_unicode():
    assert encoding("Order shipped \U0001F389") == "UCS-2"


def test_plain_text_is_gsm():
    assert encoding("Your code is 123456") == "GSM-7"
