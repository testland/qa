from report.build import build_html, load_charts


def test_every_chart_is_a_figure_with_an_image():
    charts = load_charts()
    doc = build_html(charts)
    assert doc.count("<figure>") == len(charts)
    assert doc.count("<img ") == len(charts)


def test_sections_keep_content_order():
    doc = build_html(load_charts())
    assert doc.index("<h2>Highlights</h2>") < doc.index("<h2>Operations</h2>") < doc.index("<h2>Sustainability</h2>")
