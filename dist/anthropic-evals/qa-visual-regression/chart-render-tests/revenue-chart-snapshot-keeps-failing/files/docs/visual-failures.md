# revenue-report.png - last six CI runs

| Run  | Result | Pixels differing | Where the diff image is red |
|------|--------|-----------------:|-----------------------------|
| 4411 | FAIL   | 1,912 | top edge of every bar, all 12 months; header, right side |
| 4413 | PASS   | 0     | - |
| 4420 | FAIL   | 214   | header, right side ("Last refreshed 09:14:52") |
| 4426 | FAIL   | 3,377 | every bar shorter than in the baseline; header, right side |
| 4431 | FAIL   | 41    | edges of y-axis tick labels and legend text |
| 4437 | FAIL   | 188   | notification badge (baseline shows 3, actual 5) |

Baseline was recorded on the same CI runner image. The fixture data has not
changed since the baseline was recorded.
