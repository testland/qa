import json

from scripts.parse_coverage_json import parse


def test_reads_summary_counters(tmp_path):
    p = tmp_path / "c.json"
    p.write_text(json.dumps({"files": {"a.py": {"summary": {
        "num_statements": 10, "covered_lines": 7, "num_branches": 4, "covered_branches": 2}}}}))
    assert parse(p) == [{"path": "a.py", "lf": 10, "lh": 7, "brf": 4, "brh": 2}]
