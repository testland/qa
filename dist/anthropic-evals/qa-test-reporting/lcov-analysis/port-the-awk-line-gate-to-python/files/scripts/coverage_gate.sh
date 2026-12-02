#!/usr/bin/env bash
# Fail if any src/ file is under 75% line coverage.
awk -F: '/^SF:/ { f = $2 }
         /^LF:/ { lf = $2 }
         /^LH:/ { if (f ~ /^src\// && lf > 0 && $2 / lf < 0.75) { print f; bad = 1 } }
         END    { exit bad }' "$1"
