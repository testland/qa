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
