import hashlib
import subprocess
from pathlib import Path

LEGAL_TEXT_SHA256 = Path("tests/pdf-baselines/prospectus-legal.sha256")


def test_legal_pages_wording_unchanged():
    text = subprocess.run(
        ["pdftotext", "-f", "7", "-l", "480", "build/prospectus.pdf", "-"],
        check=True, capture_output=True, text=True,
    ).stdout
    normalized = " ".join(text.split())
    digest = hashlib.sha256(normalized.encode()).hexdigest()
    assert digest == LEGAL_TEXT_SHA256.read_text().strip()
