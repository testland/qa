from tools.lockcheck import replay


def ev(t, thread, op, lock):
    return {"t": t, "thread": thread, "op": op, "lock": lock}


def test_reports_a_deadlock_in_the_trace():
    events = [
        ev(0.1, "a", "acquired", "x"),
        ev(0.2, "b", "acquired", "y"),
        ev(0.3, "a", "wait", "y"),
        ev(0.4, "b", "wait", "x"),
    ]
    assert replay(events) == [["b", "a"]]


def test_clean_trace_has_no_deadlock():
    events = [
        ev(0.1, "a", "acquired", "x"),
        ev(0.2, "b", "wait", "x"),
        ev(0.3, "a", "released", "x"),
        ev(0.4, "b", "acquired", "x"),
        ev(0.5, "b", "released", "x"),
    ]
    assert replay(events) == []
