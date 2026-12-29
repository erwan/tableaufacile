"""PDF rendering of electric panel labels.

Geometry follows the standard DIN rail pitch: one module is 18 mm wide.
Band heights are taken from qlefevre/etiquettes-tableau-electrique's print CSS.
"""

from __future__ import annotations

from typing import NamedTuple

from reportlab.lib.colors import HexColor, black, white
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.units import mm
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas as pdfcanvas

# One DIN module. Do not change: it must match the physical breaker pitch.
MODULE_W = 18 * mm

PAGE_MARGIN = 10 * mm
ROW_GAP = 8 * mm
ICON_PAD = 1.2 * mm
TEXT_PAD = 1.0 * mm
MAX_FONT = 9.0
MIN_FONT = 4.0
LEADING_RATIO = 1.15

LABEL_FONT = "Helvetica"
LOCATION_FONT = "Helvetica-Bold"

CUT_COLOR = HexColor("#bbbbbb")
TICK_LEN = 3 * mm


class Format(NamedTuple):
    """Vertical layout of one label strip."""

    icon: float
    label: float
    location: float | None
    #: Paint the module colour behind the label instead of the location band.
    colored_label: bool = False

    @property
    def height(self) -> float:
        return self.icon + self.label + (self.location or 0)


FORMATS: dict[str, Format] = {
    # 18 mm: no location band, the colour goes on the label. The icon band is
    # the same 10 mm as 3cm, so the pictogram comes out the same size.
    "1.8cm": Format(10 * mm, 8 * mm, None, colored_label=True),
    "3cm": Format(10 * mm, 7 * mm, 13 * mm),
    "3cm-app": Format(18 * mm, 12 * mm, None),
    "5cm": Format(18 * mm, 10 * mm, 22 * mm),
}

#: Formats that silently drop a module's `location` because they have no band
#: for it. panel.py warns when a description uses one of these with locations.
FORMATS_WITHOUT_LOCATION = frozenset(
    name for name, fmt in FORMATS.items() if fmt.location is None
)

DEFAULT_COLOR = "#666666"

COLORS: dict[str, str] = {
    "gris": "#666666",
    "bleu": "#186b9c",
    "ocre": "#e49d21",
    "violet": "#772581",
    "rouge": "#cc0000",
    "vert": "#2F8125",
    "marron": "#9C4918",
    "orange": "#ff7100",
    "bleuvert": "#2dacb7",
}


def strip_height(fmt: str) -> float:
    return FORMATS[fmt].height


def resolve_color(value: str | None) -> HexColor:
    if not value:
        value = DEFAULT_COLOR
    return HexColor(COLORS.get(value, value))


def _break_word(word: str, font: str, size: float, max_w: float) -> list[str]:
    """Hard-split a word that cannot fit on one line."""
    pieces, cur = [], ""
    for ch in word:
        if cur and stringWidth(cur + ch, font, size) > max_w:
            pieces.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        pieces.append(cur)
    return pieces or [word]


def _wrap(text: str, font: str, size: float, max_w: float) -> list[str]:
    """Word-wrap, honouring explicit newlines as hard breaks."""
    lines: list[str] = []
    for para in text.split("\n"):
        words = para.split()
        if not words:
            lines.append("")
            continue
        cur = ""
        for word in words:
            if stringWidth(word, font, size) > max_w:
                if cur:
                    lines.append(cur)
                    cur = ""
                pieces = _break_word(word, font, size, max_w)
                lines.extend(pieces[:-1])
                cur = pieces[-1]
                continue
            trial = f"{cur} {word}" if cur else word
            if stringWidth(trial, font, size) <= max_w:
                cur = trial
            else:
                lines.append(cur)
                cur = word
        lines.append(cur)
    return lines


def _fit_size(text: str, font: str, max_w: float, max_h: float) -> float:
    """Largest font size at which the wrapped text still fits the box."""
    size = MAX_FONT
    while size > MIN_FONT:
        lines = _wrap(text, font, size, max_w)
        if len(lines) * size * LEADING_RATIO <= max_h:
            return size
        size -= 0.25
    return MIN_FONT


def _draw_text_block(
    c: pdfcanvas.Canvas,
    text: str,
    font: str,
    color,
    cx: float,
    band_top: float,
    band_h: float,
    max_w: float,
) -> None:
    """Draw horizontally and vertically centred text inside a band.

    Each cell is sized on its own: it starts at MAX_FONT and shrinks only as
    far as this cell needs, so a short label stays large next to a long one.
    """
    if not text:
        return
    size = _fit_size(text, font, max_w, band_h - 2 * TEXT_PAD)
    leading = size * LEADING_RATIO
    lines = _wrap(text, font, size, max_w)
    keep = max(1, int((band_h - 2 * TEXT_PAD) // leading))
    lines = lines[:keep]
    block_h = len(lines) * leading
    baseline = band_top - (band_h - block_h) / 2 - size * 0.85
    c.setFont(font, size)
    c.setFillColor(color)
    for line in lines:
        c.drawCentredString(cx, baseline, line)
        baseline -= leading


def _draw_module(
    c: pdfcanvas.Canvas,
    module,
    icon_reader,
    x: float,
    top: float,
    width: float,
    fmt: str,
) -> None:
    f = FORMATS[fmt]
    cx = x + width / 2

    # --- icon band -------------------------------------------------------
    c.setStrokeColor(black)
    c.setLineWidth(0.5)
    c.line(x, top, x + width, top)

    if icon_reader is not None:
        side = min(f.icon - 2 * ICON_PAD, width - 2 * ICON_PAD)
        if side > 0:
            c.drawImage(
                icon_reader,
                cx - side / 2,
                top - f.icon + (f.icon - side) / 2,
                width=side,
                height=side,
                mask="auto",
            )

    # --- label band ------------------------------------------------------
    label_top = top - f.icon
    # In a colourless-label format the colour belongs to the location band.
    filled = f.colored_label and bool(module.color)
    if filled:
        c.setFillColor(resolve_color(module.color))
        c.rect(x, label_top - f.label, width, f.label, stroke=0, fill=1)
    _draw_text_block(
        c,
        module.label,
        LOCATION_FONT if filled else LABEL_FONT,
        white if filled else black,
        cx,
        label_top,
        f.label,
        width - 2 * TEXT_PAD,
    )

    # --- location band ---------------------------------------------------
    if f.location is None:
        # No location row: close the strip with a rule.
        c.setStrokeColor(black)
        c.setLineWidth(0.5)
        c.line(x, label_top - f.label, x + width, label_top - f.label)
        return

    loc_top = label_top - f.label
    # Only paint a band when there is something to show, so unused modules
    # stay visibly blank instead of turning into grey bars.
    if module.location or module.color:
        c.setFillColor(resolve_color(module.color))
        c.rect(x, loc_top - f.location, width, f.location, stroke=0, fill=1)
        _draw_text_block(
            c,
            module.location,
            LOCATION_FONT,
            white,
            cx,
            loc_top,
            f.location,
            width - 2 * TEXT_PAD,
        )


def _draw_cut_marks(
    c: pdfcanvas.Canvas, x: float, top: float, width: float, height: float
) -> None:
    bottom = top - height
    right = x + width
    c.setStrokeColor(CUT_COLOR)
    c.setLineWidth(0.25)
    c.rect(x, bottom, width, height, stroke=1, fill=0)
    for cx_, cy_ in ((x, top), (right, top), (x, bottom), (right, bottom)):
        c.line(cx_ - TICK_LEN, cy_, cx_ + TICK_LEN, cy_)
        c.line(cx_, cy_ - TICK_LEN, cx_, cy_ + TICK_LEN)


def _draw_row(
    c: pdfcanvas.Canvas,
    modules,
    icon_readers,
    x0: float,
    top: float,
    fmt: str,
    cut_marks: bool,
) -> None:
    f = FORMATS[fmt]
    height = f.height
    row_w = sum(m.size for m in modules) * MODULE_W

    if cut_marks:
        _draw_cut_marks(c, x0, top, row_w, height)

    widths = [MODULE_W * m.size for m in modules]

    x = x0
    for module, width in zip(modules, widths):
        _draw_module(c, module, icon_readers.get(module.icon), x, top, width, fmt)
        x += width

    # Hairline separators between coloured cells, as on the website. Whichever
    # band carries the colour is the bottom one, so both cases share this code.
    sep_h = f.location or (f.label if f.colored_label else 0)
    if sep_h:
        band_bottom = top - height
        c.setStrokeColor(white)
        c.setLineWidth(0.5)
        x = x0
        for module in modules[:-1]:
            x += MODULE_W * module.size
            c.line(x, band_bottom, x, band_bottom + sep_h)


def render(panel, out_path: str) -> int:
    """Render a Panel to a PDF file. Returns the number of pages written."""
    page_w, page_h = landscape(A4)
    c = pdfcanvas.Canvas(str(out_path), pagesize=(page_w, page_h))
    c.setTitle(panel.title or "Étiquettes tableau électrique")
    c.setAuthor("etiquettes")

    icon_readers = panel.icon_readers()
    height = strip_height(panel.format)
    y = page_h - PAGE_MARGIN
    pages = 1

    for row in panel.rows:
        if y - height < PAGE_MARGIN:
            c.showPage()
            pages += 1
            y = page_h - PAGE_MARGIN
        row_w = sum(m.size for m in row) * MODULE_W
        x0 = (page_w - row_w) / 2
        _draw_row(c, row, icon_readers, x0, y, panel.format, panel.cut_marks)
        y -= height + ROW_GAP

    c.save()
    return pages
