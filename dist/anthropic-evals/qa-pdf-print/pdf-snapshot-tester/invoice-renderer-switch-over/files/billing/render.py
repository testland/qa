import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

from billing.templates import invoice_html


def render_invoice(invoice_id: str, out: Path, renderer: str | None = None) -> Path:
    renderer = renderer or os.environ.get("INVOICE_RENDERER", "wkhtmltopdf")
    html = invoice_html(invoice_id)
    if renderer == "wkhtmltopdf":
        src = out.with_suffix(".html")
        src.write_text(html, encoding="utf-8")
        subprocess.run(
            ["wkhtmltopdf", "--page-size", "A4", "--margin-top", "12mm",
             "--margin-bottom", "12mm", "--enable-local-file-access", str(src), str(out)],
            check=True,
        )
    elif renderer == "chromium":
        with sync_playwright() as p:
            browser = p.chromium.launch()
            page = browser.new_page()
            page.set_content(html, wait_until="networkidle")
            page.pdf(path=str(out), format="A4", print_background=True,
                     prefer_css_page_size=True)
            browser.close()
    else:
        raise ValueError(f"unknown renderer {renderer!r}")
    return out
