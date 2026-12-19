from scripts.summarize import summarize


def violation(rule, impact, tags, n):
    return {"id": rule, "impact": impact, "tags": tags,
            "nodes": [{"target": [f"#n{i}"]} for i in range(n)]}


def test_counts_instances_per_rule():
    pages = [{"url": "/a", "violations": [violation("image-alt", "critical", ["wcag2a", "wcag111"], 2)]},
             {"url": "/b", "violations": [violation("image-alt", "critical", ["wcag2a", "wcag111"], 1)]}]
    s = summarize(pages)
    assert s["by_rule"]["image-alt"]["count"] == 3
    assert s["by_rule"]["image-alt"]["pages"] == {"/a", "/b"}


def test_aa_total_includes_level_a():
    pages = [{"url": "/a", "violations": [
        violation("image-alt", "critical", ["wcag2a", "wcag111"], 2),
        violation("color-contrast", "serious", ["wcag2aa", "wcag143"], 3),
    ]}]
    assert summarize(pages)["aa_failures"] == 5
