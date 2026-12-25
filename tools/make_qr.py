"""Makes icons/qr.svg, shown in Help, and pdf/qr-code.pdf, a page to print.

Usage: python3 tools/make_qr.py     (needs segno, reportlab and the fonts named in drawing.py)
"""

from pathlib import Path

import segno
from drawing import ACCENT, INK, PAGE, Sheet
from reportlab.pdfgen.canvas import Canvas

APP = Path(__file__).resolve().parent.parent
ADDRESS = "https://matt-langston.github.io/one-time-pad/"
QUIET_ZONE = 4  # the empty border that a scanner needs, in squares
STEPS = [
    "In Safari, tap the Share button. If you do not see it, tap ••• first.",
    "Scroll down and tap Add to Home Screen, then tap Add.",
    "Open it from your Home Screen while you have internet.",
    "Wait for “Works offline” at the bottom. Now it needs no internet.",
]


def draw_code(sheet, code, top, size):
    """Draws the squares, in the middle of the page."""
    squares = [list(row) for row in code.matrix]
    side = size / len(squares)
    left = (sheet.width - size) / 2
    sheet.canvas.setFillColor("black")
    path = sheet.canvas.beginPath()
    for y, row in enumerate(squares):
        for x, is_dark in enumerate(row):
            if is_dark:
                path.rect(left + x * side, sheet.height - top - (y + 1) * side, side, side)
    sheet.canvas.drawPath(path, stroke=0, fill=1)


def make_page(code):
    canvas = Canvas(str(APP / "pdf/qr-code.pdf"), pagesize=PAGE, invariant=1)
    canvas.setTitle("One-Time Pad: scan to install")
    sheet = Sheet(canvas)
    middle = sheet.width / 2
    sheet.text(middle, 96, "One-Time Pad", "Heading", 38, ACCENT, "center")
    sheet.text(
        middle, 134, "Point your iPhone’s camera at the square, then tap the link.", "Body", 18, INK, "center"
    )
    draw_code(sheet, code, 170, 280)
    sheet.text(middle, 496, ADDRESS.removeprefix("https://").rstrip("/"), "Bold", 19, INK, "center")
    for i, step in enumerate(STEPS):
        y = 552 + 34 * i
        sheet.text(84, y, str(i + 1), "Heading", 19, ACCENT)
        sheet.text(112, y, step, "Body", 17)
    canvas.showPage()
    canvas.save()


if __name__ == "__main__":
    # Level Q still reads if a quarter of the squares are dirty or damaged.
    qr = segno.make(ADDRESS, error="q", micro=False)
    qr.save(
        str(APP / "icons/qr.svg"), border=QUIET_ZONE, dark="#000", light="#fff", xmldecl=False, omitsize=True
    )
    make_page(qr)
