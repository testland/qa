"""Summarise an LCOV tracefile per source file: python3 parse_lcov.py lcov.info > out.json"""
import json
import sys


def parse(path):
    files, cur = [], None
    for raw in open(path):
        line = raw.strip()
        if line.startswith("SF:"):
            cur = {"path": line[3:], "lines": {}, "branches": []}
        elif line.startswith("DA:"):
            nr, hits = line[3:].split(",")[:2]
            cur["lines"][int(nr)] = int(hits)
        elif line.startswith("BRDA:"):
            taken = line.rsplit(",", 1)[1]
            cur["branches"].append(0 if taken == "-" else int(taken))
        elif line == "end_of_record":
            files.append({
                "path": cur["path"],
                "lf": len(cur["lines"]),
                "lh": sum(1 for h in cur["lines"].values() if h > 0),
                "brf": len(cur["branches"]),
                "brh": sum(1 for t in cur["branches"] if t > 0),
            })
    return files


if __name__ == "__main__":
    json.dump(parse(sys.argv[1]), sys.stdout, indent=1)
