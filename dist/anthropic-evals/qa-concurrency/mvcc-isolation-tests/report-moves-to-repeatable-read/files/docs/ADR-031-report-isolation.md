# ADR-031: run the finance daily report at REPEATABLE READ

Status: accepted, not yet deployed.

## Context

The report reads count and revenue in two statements. At READ COMMITTED each
statement sees the data committed when it starts, so the pair can disagree.

## What each level allows (from the SQL standard)

| Level           | Dirty read | Non-repeatable read | Phantom read |
|-----------------|------------|---------------------|--------------|
| Read committed  | no         | possible            | possible     |
| Repeatable read | no         | no                  | possible     |
| Serializable    | no         | no                  | no           |

## Decision

Run the report at REPEATABLE READ. Because phantoms are still possible at that
level, the report re-runs the count after the revenue query and retries (up to
3 times) when the two counts differ.
