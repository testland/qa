# Lock checker says the load-test trace is clean, but ingestd still hung

## Problem Description

`ingestd` stopped making progress for 40 minutes on 11 December (INC-904) and
was restarted before anyone captured stacks. The service has a `LOCK_TRACE=1`
mode that logs every lock wait, acquire and release, and we have a trace from
the load test we ran on 17 December. `tools/lockcheck.py` replays a trace and
reports deadlocks; on that trace it prints `OK: no deadlock in 36 events`, so
the team has concluded the hang was not a locking problem and is about to spend
the next sprint on the network client.

I am not convinced. The load test did not hang either, so a replay of what
happened in it was always going to come back clean. I want `lockcheck` to also
tell us whether the locking done in a trace could deadlock under a different
interleaving, even if that run itself completed.

## Output Specification

- Extend `tools/lockcheck.py` with that check and make the command-line tool
  report it; keep the existing replay behaviour.
- Add tests for the new check under `tests/`; the existing tests must keep
  passing (`python -m pytest`; standard library only).
- Run the tool on `traces/loadtest-2026-12-17.jsonl` and write the verdict, with
  the evidence, in `docs/INC-904-trace-review.md`.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: tools/__init__.py ===============
"""Operational tooling for ingestd."""

=============== FILE: tools/lockcheck.py ===============
"""Replay a lock trace from ingestd's LOCK_TRACE=1 mode and report deadlocks.

Each line of a trace is a JSON object:
  {"t": <seconds>, "thread": <name>, "op": "wait" | "acquired" | "released", "lock": <name>}
"""
import json
import sys


def load(path):
    with open(path) as fh:
        return [json.loads(line) for line in fh if line.strip()]


def replay(events):
    """Return a list of deadlocks seen in the trace, each as a list of thread names."""
    holder = {}    # lock -> thread holding it
    waiting = {}   # thread -> lock it is waiting for
    found = []
    for ev in events:
        thread, op, lock = ev["thread"], ev["op"], ev["lock"]
        if op == "wait":
            waiting[thread] = lock
            chain, cur = [thread], thread
            while cur in waiting and waiting[cur] in holder:
                cur = holder[waiting[cur]]
                if cur == thread:
                    found.append(chain)
                    break
                if cur in chain:
                    break
                chain.append(cur)
        elif op == "acquired":
            waiting.pop(thread, None)
            holder[lock] = thread
        elif op == "released":
            holder.pop(lock, None)
    return found


def main(argv):
    events = load(argv[1])
    deadlocks = replay(events)
    if deadlocks:
        for d in deadlocks:
            print("DEADLOCK: " + " -> ".join(d))
        return 1
    print(f"OK: no deadlock in {len(events)} events")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

=============== FILE: tests/test_lockcheck.py ===============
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

=============== FILE: traces/loadtest-2026-12-17.jsonl ===============
{"t": 0.01, "thread": "worker-1", "op": "acquired", "lock": "cache"}
{"t": 0.011, "thread": "worker-1", "op": "acquired", "lock": "index"}
{"t": 0.013, "thread": "worker-1", "op": "released", "lock": "index"}
{"t": 0.014, "thread": "worker-1", "op": "released", "lock": "cache"}
{"t": 0.02, "thread": "worker-2", "op": "acquired", "lock": "index"}
{"t": 0.021, "thread": "worker-2", "op": "acquired", "lock": "wal"}
{"t": 0.024, "thread": "worker-2", "op": "released", "lock": "wal"}
{"t": 0.025, "thread": "worker-2", "op": "released", "lock": "index"}
{"t": 0.03, "thread": "worker-3", "op": "acquired", "lock": "cache"}
{"t": 0.031, "thread": "worker-1", "op": "wait", "lock": "cache"}
{"t": 0.034, "thread": "worker-3", "op": "released", "lock": "cache"}
{"t": 0.035, "thread": "worker-1", "op": "acquired", "lock": "cache"}
{"t": 0.036, "thread": "worker-1", "op": "acquired", "lock": "index"}
{"t": 0.037, "thread": "worker-1", "op": "released", "lock": "index"}
{"t": 0.038, "thread": "worker-1", "op": "released", "lock": "cache"}
{"t": 0.04, "thread": "worker-2", "op": "acquired", "lock": "index"}
{"t": 0.041, "thread": "worker-2", "op": "acquired", "lock": "stats"}
{"t": 0.042, "thread": "worker-2", "op": "released", "lock": "stats"}
{"t": 0.043, "thread": "worker-2", "op": "released", "lock": "index"}
{"t": 0.05, "thread": "flusher", "op": "acquired", "lock": "wal"}
{"t": 0.051, "thread": "flusher", "op": "acquired", "lock": "stats"}
{"t": 0.052, "thread": "flusher", "op": "released", "lock": "stats"}
{"t": 0.053, "thread": "flusher", "op": "acquired", "lock": "cache"}
{"t": 0.055, "thread": "flusher", "op": "released", "lock": "cache"}
{"t": 0.056, "thread": "flusher", "op": "released", "lock": "wal"}
{"t": 0.06, "thread": "worker-2", "op": "acquired", "lock": "index"}
{"t": 0.061, "thread": "worker-2", "op": "acquired", "lock": "wal"}
{"t": 0.062, "thread": "worker-1", "op": "wait", "lock": "index"}
{"t": 0.063, "thread": "worker-2", "op": "released", "lock": "wal"}
{"t": 0.064, "thread": "worker-2", "op": "released", "lock": "index"}
{"t": 0.065, "thread": "worker-1", "op": "acquired", "lock": "index"}
{"t": 0.066, "thread": "worker-1", "op": "released", "lock": "index"}
{"t": 0.07, "thread": "flusher", "op": "acquired", "lock": "wal"}
{"t": 0.071, "thread": "flusher", "op": "acquired", "lock": "cache"}
{"t": 0.072, "thread": "flusher", "op": "released", "lock": "cache"}
{"t": 0.073, "thread": "flusher", "op": "released", "lock": "wal"}
