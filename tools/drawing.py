"""The slider's arithmetic and the drawing helpers for make_sheets.py."""

from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# On Debian and Ubuntu: apt install fonts-crosextra-caladea fonts-crosextra-carlito fonts-dejavu-core
SYSTEM_FONTS = Path("/usr/share/fonts/truetype")
FONTS = {
    "Heading": SYSTEM_FONTS / "crosextra/Caladea-Bold.ttf",
    "Body": SYSTEM_FONTS / "crosextra/Carlito-Regular.ttf",
    "Bold": SYSTEM_FONTS / "crosextra/Carlito-Bold.ttf",
    "Suits": SYSTEM_FONTS / "dejavu/DejaVuSans.ttf",
    "Handwriting": Path(__file__).parent / "fonts/PatrickHand-Regular.ttf",
}
for font_name, font_file in FONTS.items():
    pdfmetrics.registerFont(TTFont(font_name, str(font_file)))

INK = HexColor("#1d1a17")
MID = HexColor("#6d655d")
PALE = HexColor("#f1ebe2")
ACCENT = HexColor("#8a3b1c")
LINE = HexColor("#3a342f")
PEN = HexColor("#1f3f8f")

PAGE = (612, 792)  # US letter, in points
MARGIN = 36

LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
SYMBOLS = "1@2$3&?4+-5/6;7()=89!#0%:."


def encode(message, key):
    """Codes one letter: code = message - key - 1."""
    return LETTERS[(LETTERS.index(message) - LETTERS.index(key) - 1) % 26]


def decode(code, key):
    """The other way: message = code + key + 1."""
    return LETTERS[(LETTERS.index(code) + LETTERS.index(key) + 1) % 26]


def columns(start, cell, gap):
    """The left edges of ten boxes, with a gap after the fifth."""
    return [start + i * cell + (gap if i >= 5 else 0) for i in range(10)]


class Sheet:
    """One page. Positions are in points from the left edge and down from the top."""

    def __init__(self, canvas):
        self.canvas = canvas
        self.width, self.height = PAGE
        self.left = MARGIN
        self.right = self.width - MARGIN
        self.limit = self.right  # text that starts at the left of a box must end before this

    def text(self, x, y, text, font="Body", size=12, color=INK, align="left"):
        if align == "left" and x + pdfmetrics.stringWidth(text, font, size) > self.limit:
            raise ValueError(f"This text runs past its box: {text}")
        self.canvas.setFont(font, size)
        self.canvas.setFillColor(color)
        draw = {
            "left": self.canvas.drawString,
            "center": self.canvas.drawCentredString,
            "right": self.canvas.drawRightString,
        }[align]
        draw(x, self.height - y, text)

    def rich_text(self, x, y, parts, size=12):
        """Writes several parts one after the other. Each part is (font, text, color)."""
        for font, text, color in parts:
            self.text(x, y, text, font, size, color)
            x += pdfmetrics.stringWidth(text, font, size)

    def handwriting(self, x, y, text, size=22, align="center"):
        self.text(x, y, text, "Handwriting", size, PEN, align)

    def line(self, x1, y1, x2, y2, width=0.8, color=LINE):
        self.canvas.setLineWidth(width)
        self.canvas.setStrokeColor(color)
        self.canvas.setDash([])
        self.canvas.line(x1, self.height - y1, x2, self.height - y2)
        self.canvas.setDash([])

    def box(self, x, y, width, height, line_width=0.9, fill=None, color=LINE):
        self.canvas.setLineWidth(line_width)
        self.canvas.setStrokeColor(color)
        self.canvas.setDash([])
        if fill:
            self.canvas.setFillColor(fill)
        self.canvas.rect(x, self.height - y - height, width, height, fill=1 if fill else 0)
        self.canvas.setDash([])

    def field(self, x, y, label, end, size=12):
        """A label, and a line to write on that stops at end."""
        self.text(x, y, label, "Bold", size)
        self.line(x + pdfmetrics.stringWidth(label, "Bold", size) + 5, y + 2, end, y + 2, 0.7)

    def key_box(self, x, y, width, height, letter=None, state=None):
        """A box for a key letter. Two corner ticks invite a slash through the letter."""
        self.box(x, y, width, height, 1.1)
        tick = 0.17 * min(width, height)
        gap = 0.05 * min(width, height)
        left, right = x + gap, x + width - gap
        top, bottom = y + gap, y + height - gap
        self.line(left, bottom, left + tick, bottom - tick, 1.1, ACCENT)
        self.line(right, top, right - tick, top + tick, 1.1, ACCENT)
        if letter:
            self.text(x + width / 2, y + height * 0.5 + 7, letter, "Bold", 20, align="center")
        if state == "used":
            self.line(left, bottom, right, top, 2.6, ACCENT)
        if state == "next":
            self.box(x - 2, y - 2, width + 4, height + 4, 2.8, color=ACCENT)

    def title(self, text, subtitle, right=None):
        self.text(self.left, 62, text, "Heading", 26)
        self.text(self.left, 80, subtitle, "Body", 13, MID)
        if right:
            self.text(self.right, 60, right, "Bold", 13, align="right")
