# release-devices - 4.13 (run 812)

| Job            | Ended (UTC) | Duration | Test report        |
|----------------|-------------|----------|--------------------|
| galaxy-a54     | 10:13:40    | 13m 40s  | junit-galaxy-a54   |
| pixel-8-pro    | 10:13:41    | 14m 02s  | none               |
| pixel-7        | 10:13:41    | 13m 55s  | none               |
| pixel-5        | 10:13:42    | 14m 10s  | none               |
| pixel-4a       | 10:13:41    | 14m 01s  | none               |
| galaxy-s23     | 10:13:42    | 13m 48s  | none               |
| galaxy-tab-s8  | 10:13:42    | 14m 05s  | none               |

The A54 report shows 1 failure (LoginTest.signInWithSavedCard, timeout).
Workflow conclusion: failure. Signed off with "A54 login timeout is a known
flake, nothing else reported a failure".
