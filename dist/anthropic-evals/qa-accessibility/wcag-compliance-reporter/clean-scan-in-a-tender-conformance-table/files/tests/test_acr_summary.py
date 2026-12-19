from scripts.acr_summary import failing_criteria, sc_from_tag, summary


def test_sc_from_tag():
    assert sc_from_tag("wcag143") == "1.4.3"
    assert sc_from_tag("wcag1410") == "1.4.10"
    assert sc_from_tag("wcag2aa") is None


def test_failing_criterion_is_does_not_support():
    scan = {"pages": [{"url": "/a", "violations": [
        {"id": "image-alt", "tags": ["wcag2a", "wcag111"], "nodes": [{"target": ["img"]}]}]}]}
    rows = summary([["1.1.1", "A", "Non-text Content"]], failing_criteria(scan))
    assert rows[0][3] == "Does Not Support"
