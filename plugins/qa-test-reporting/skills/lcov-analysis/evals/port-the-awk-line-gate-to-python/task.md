# Port the per-file line coverage gate from awk to Python

## Problem Description

`edge-proxy` is C++. CI captures coverage with lcov, post-processes the tracefile,
and then gates it with a one-line awk script: any file under `src/` below 75% line
coverage fails the build. The new CI base image drops awk (and we were going to
replace this anyway, because when it fails it prints a bare path and nobody can
tell by how much).

Please replace `scripts/coverage_gate.sh` with `scripts/coverage_gate.py`: same
rule (every `src/` file at 75% line coverage or more), but print a per-file table
with covered/total lines and the percentage, then the failing files, and exit
non-zero if any file fails.

The tracefile from last night's main build is attached as
`build/coverage/app.info`, along with the CI step that produces it. Python 3
standard library only.

## Output Specification

- Write `scripts/coverage_gate.py`, run as
  `python3 scripts/coverage_gate.py build/coverage/app.info`.
- Run it against the attached tracefile and include the exact output and exit
  code in your answer, plus a sentence on whether main currently passes.
- Delete nothing; leave `tools/` and `ci/` as they are unless you find a reason
  to change them, and if you do, explain it.

## Input Files

Extract the following files before beginning.

=============== FILE: ci/coverage.sh ===============
#!/usr/bin/env bash
set -euo pipefail
lcov --capture --directory build/obj --output-file build/coverage/raw.info
python3 tools/strip_generated.py build/coverage/raw.info tools/generated_ranges.json \
  > build/coverage/app.info
bash scripts/coverage_gate.sh build/coverage/app.info

=============== FILE: scripts/coverage_gate.sh ===============
#!/usr/bin/env bash
# Fail if any src/ file is under 75% line coverage.
awk -F: '/^SF:/ { f = $2 }
         /^LF:/ { lf = $2 }
         /^LH:/ { if (f ~ /^src\// && lf > 0 && $2 / lf < 0.75) { print f; bad = 1 } }
         END    { exit bad }' "$1"

=============== FILE: tools/strip_generated.py ===============
"""Drop coverage records for the generated lookup tables embedded in a few
codec sources (tools/gen_tables.py writes them between marker comments).
They are not hand-written code, so they should not count either way.
Also rewrites SF paths to be repo-relative."""
import json
import sys


def main(info_path, ranges_path):
    ranges = json.load(open(ranges_path))
    current = []
    for raw in open(info_path):
        line = raw.rstrip("\n")
        if line.startswith("SF:"):
            path = line[3:]
            if "/src/" in path:
                path = "src/" + path.split("/src/", 1)[1]
            current = ranges.get(path, [])
            print("SF:" + path)
            continue
        if line.startswith(("DA:", "BRDA:")) and current:
            nr = int(line.split(":", 1)[1].split(",", 1)[0])
            if any(lo <= nr <= hi for lo, hi in current):
                continue
        print(line)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

=============== FILE: tools/generated_ranges.json ===============
{
  "src/codec/crc32.cc": [[12, 23]],
  "src/codec/varint.cc": [[10, 21]]
}

=============== FILE: build/coverage/app.info ===============
TN:
SF:src/codec/crc32.cc
FN:28,_ZN5codec5crc32EPKhm
FNDA:212,_ZN5codec5crc32EPKhm
FNF:1
FNH:1
DA:28,212
DA:29,212
DA:30,212
DA:31,4096
DA:32,4096
DA:34,212
DA:36,212
DA:38,0
DA:39,0
DA:41,212
BRDA:31,0,0,4096
BRDA:31,0,1,212
BRDA:36,0,0,0
BRDA:36,0,1,212
BRF:4
BRH:3
LF:20
LH:9
end_of_record
TN:
SF:src/codec/varint.cc
FN:24,_ZN5codec12decode_varintEPKhmPm
FNDA:140,_ZN5codec12decode_varintEPKhmPm
FNF:1
FNH:1
DA:24,140
DA:25,140
DA:27,140
DA:28,140
DA:29,0
DA:31,96
DA:33,0
DA:34,0
BRDA:27,0,0,96
BRDA:27,0,1,44
BRDA:28,0,0,0
BRDA:28,0,1,140
BRF:4
BRH:3
LF:16
LH:13
end_of_record
TN:
SF:src/net/socket.cc
FN:12,_ZN3net6Socket4sendEPKcm
FN:30,_ZN3net6Socket5closeEv
FNDA:57,_ZN3net6Socket4sendEPKcm
FNDA:9,_ZN3net6Socket5closeEv
FNF:2
FNH:2
DA:12,57
DA:13,57
DA:15,57
DA:16,3
DA:18,54
DA:30,9
DA:31,9
DA:33,0
BRDA:15,0,0,3
BRDA:15,0,1,54
BRF:2
BRH:2
LF:8
LH:7
end_of_record
TN:
SF:src/util/strings.cc
FN:8,_ZN4util4trimERKNSt7__cxx1112basic_stringIcEE
FN:19,_ZN4util5splitERKNSt7__cxx1112basic_stringIcEEc
FNDA:31,_ZN4util4trimERKNSt7__cxx1112basic_stringIcEE
FNDA:0,_ZN4util5splitERKNSt7__cxx1112basic_stringIcEEc
FNF:2
FNH:1
DA:8,31
DA:9,31
DA:11,31
DA:14,31
DA:15,0
DA:19,0
DA:20,0
DA:22,0
BRDA:14,0,0,31
BRDA:14,0,1,0
BRDA:20,0,0,-
BRDA:20,0,1,-
BRF:4
BRH:1
LF:8
LH:4
end_of_record
