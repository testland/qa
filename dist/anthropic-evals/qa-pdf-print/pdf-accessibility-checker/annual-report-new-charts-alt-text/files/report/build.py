"""Builds the annual report: HTML from content/, then a PDF/UA-1 file."""
import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "out" / "annual-report-2026.pdf"


def load_charts(path=ROOT / "content" / "charts.json"):
    return json.loads(Path(path).read_text())


def figure(chart):
    alt = chart.get("alt") or Path(chart["file"]).name
    return (
        "<figure>\n"
        f'  <img src="charts/{html.escape(chart["file"])}" alt="{html.escape(alt)}">\n'
        f"  <figcaption>{html.escape(chart['caption'])}</figcaption>\n"
        "</figure>"
    )


def build_html(charts):
    sections = []
    for name in dict.fromkeys(c["section"] for c in charts):
        figures = "\n".join(figure(c) for c in charts if c["section"] == name)
        sections.append(f"<section>\n<h2>{html.escape(name)}</h2>\n{figures}\n</section>")
    return (
        '<!doctype html>\n<html lang="en">\n<head><title>Annual Report 2026</title></head>\n'
        "<body>\n<h1>Annual Report 2026</h1>\n" + "\n".join(sections) + "\n</body>\n</html>\n"
    )


def render_pdf(document_html, out_path=OUT):
    from weasyprint import HTML  # installed on the CI runner only

    out_path.parent.mkdir(exist_ok=True)
    HTML(string=document_html, base_url=str(ROOT / "content")).write_pdf(
        out_path, pdf_variant="pdf/ua-1"
    )


if __name__ == "__main__":
    render_pdf(build_html(load_charts()))
