from app.sms import OptedOut, RegionNotEnabled, UnreachableNumber


def test_errors_are_distinct_types():
    assert not issubclass(OptedOut, UnreachableNumber)
    assert not issubclass(RegionNotEnabled, UnreachableNumber)
