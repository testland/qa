from pathlib import Path

from weasyprint import CSS, HTML

from services.mailer.templates import render_template

STYLES = Path(__file__).resolve().parents[2] / "styles" / "statement-print.css"


def statement_pdf(statement_id: str) -> bytes:
    html = render_template("statement.html", statement_id=statement_id)
    return HTML(string=html, base_url=str(STYLES.parent)).write_pdf(
        stylesheets=[CSS(filename=str(STYLES))]
    )
