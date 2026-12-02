from scripts.load_history import load


def test_reads_one_series_per_file(tmp_path):
    p = tmp_path / "h.csv"
    p.write_text("date,sha,a.py,b.py\n2026-01-05,abc1234,80.0,50.5\n2026-01-12,def5678,79.5,51.0\n")
    s = load(p)
    assert s["a.py"] == [("2026-01-05", "abc1234", 80.0), ("2026-01-12", "def5678", 79.5)]
    assert s["b.py"][-1][2] == 51.0
