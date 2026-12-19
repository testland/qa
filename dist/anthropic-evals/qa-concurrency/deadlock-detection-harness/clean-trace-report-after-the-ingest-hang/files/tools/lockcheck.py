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
