# Test scorecard

We score test files 1 to 5 on six axes when coaching. The file score is the
average of the axis scores. Scores go in the coaching thread, not the PR review.

| Axis | 5 | 3 | 1 |
|---|---|---|---|
| AAA phase separation | Phases visually separated, exactly one Act | One Act, but arrange lines appear after it | No phase boundary: actions and checks interleaved |
| Single responsibility | One logical assertion target | Two unrelated targets in one test | Walks a workflow, verifying each stage |
| Naming | Subject, scenario and expected outcome | Subject plus a vague verb ("works") | No subject: "works", "test 1" |
| Fixture coupling | Built inline in the test | Cross-file factory producing fresh instances | Cross-file global fixture shared by unrelated suites |
| Magic literals | Every literal in the cause-effect chain named | Unnamed but obviously related | Same literals copy-pasted across tests |
| Setup time | Under 100 ms, in-memory | 1 to 5 s, touches a real dependency | Over 5 s, mitigated by a shared mutable fixture |
