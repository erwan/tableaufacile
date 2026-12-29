"""Panel description: YAML loading, validation and the icon catalogue."""

from __future__ import annotations

import difflib
import re
import unicodedata
from dataclasses import dataclass, field
from functools import lru_cache
from importlib.resources import files
from pathlib import Path

import yaml
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader

from .render import (
    COLORS,
    FORMATS,
    FORMATS_WITHOUT_LOCATION,
    MODULE_W,
    PAGE_MARGIN,
)

ICON_DIR = files("etiquettes") / "icons"

# Human-readable French names whose normalised form differs from the file stem.
# Anything that already normalises to a stem (Éclairage -> eclairage, Chaudière
# -> chaudiere, ...) needs no entry here.
ALIASES: dict[str, str] = {
    "prise-de-courant": "prise",
    "prise-de-terre": "prise-terre",
    "prise-20a": "prise",
    "plaque-de-cuisson": "plaque-cuisson",
    "chargeur-de-voiture": "chargeur-voiture",
    "chargeur-vehicule-electrique": "chargeur-voiture",
    "contacteur-hp-hc": "contacteur-hphc",
    "contacteur-heures-creuses": "contacteur-hphc",
    "telerupteur": "eclairage",
    "lumiere": "eclairage",
    "eau-chaude": "chauffe-eau",
    "ballon-d-eau-chaude": "chauffe-eau",
    "chauffage": "radiateur",
    "convecteur": "radiateur",
    "seche-serviette": "radiateur",
    "clim": "climatiseur",
    "frigo": "refrigerateur",
    "congelo": "congelateur",
    "volet-roulant": "volets",
    "volets-roulants": "volets",
    "domotique": "smart-home",
    "sonnette": "sonnerie",
    "carillon": "sonnerie",
    "differentiel": "interrupteur-differentiel",
    "inter-differentiel": "interrupteur-differentiel",
    "id": "interrupteur-differentiel",
    "vide": "none",
    "libre": "none",
    "aucun": "none",
}

HEX_RE = re.compile(r"^#[0-9a-fA-F]{6}$")

MAX_ROW_WIDTH = landscape(A4)[0] - 2 * PAGE_MARGIN
MAX_MODULES_PER_ROW = int(MAX_ROW_WIDTH // MODULE_W)

VALID_MODULE_KEYS = {"icon", "label", "location", "color", "size"}
VALID_PANEL_KEYS = {"title", "format", "modules_per_row", "cut_marks", "rows"}


class PanelError(Exception):
    """One or more problems found in the YAML description."""

    def __init__(self, problems: list[str]):
        self.problems = problems
        super().__init__("\n".join(problems))


@lru_cache(maxsize=1)
def available_icons() -> tuple[str, ...]:
    return tuple(sorted(p.stem for p in Path(str(ICON_DIR)).glob("*.png")))


def normalize(value: str) -> str:
    """'Interrupteur différentiel' -> 'interrupteur-differentiel'."""
    stripped = "".join(
        ch
        for ch in unicodedata.normalize("NFD", value)
        if unicodedata.category(ch) != "Mn"
    )
    return re.sub(r"-+", "-", re.sub(r"[^a-z0-9]+", "-", stripped.lower())).strip("-")


def resolve_icon(value: str) -> str | None:
    """Map an icon name or a French appliance name to an icon stem."""
    key = normalize(value)
    key = ALIASES.get(key, key)
    return key if key in available_icons() else None


def icon_path(stem: str) -> Path:
    return Path(str(ICON_DIR / f"{stem}.png"))


@dataclass
class Module:
    icon: str | None = None
    label: str = ""
    location: str = ""
    color: str | None = None
    size: int = 1


@dataclass
class Panel:
    rows: list[list[Module]] = field(default_factory=list)
    format: str = "3cm"
    modules_per_row: int | None = 13
    cut_marks: bool = True
    title: str = ""
    #: Non-fatal notes about the description, surfaced by the CLI on stderr.
    warnings: list[str] = field(default_factory=list)

    def icon_readers(self) -> dict[str, ImageReader]:
        stems = {m.icon for row in self.rows for m in row if m.icon}
        return {stem: ImageReader(str(icon_path(stem))) for stem in stems}


def _parse_module(raw, where: str, problems: list[str]) -> Module:
    if raw is None:
        return Module()
    if isinstance(raw, str):
        raw = {"label": raw}
    if not isinstance(raw, dict):
        problems.append(
            f"{where}: expected a mapping or a string, got {type(raw).__name__}"
        )
        return Module()

    unknown = set(raw) - VALID_MODULE_KEYS
    if unknown:
        problems.append(
            f"{where}: unknown key(s) {sorted(unknown)}; "
            f"valid keys are {sorted(VALID_MODULE_KEYS)}"
        )

    label = str(raw.get("label") or "")
    location = str(raw.get("location") or "")

    size = raw.get("size", 1)
    if not isinstance(size, int) or isinstance(size, bool) or size < 1:
        problems.append(f"{where}: 'size' must be an integer >= 1, got {size!r}")
        size = 1

    color = raw.get("color")
    if color is not None:
        color = str(color)
        if color not in COLORS and not HEX_RE.match(color):
            problems.append(
                f"{where}: unknown color {color!r}; use one of "
                f"{sorted(COLORS)} or a '#rrggbb' value"
            )
            color = None

    icon = None
    requested = raw.get("icon")
    if requested is not None:
        icon = resolve_icon(str(requested))
        if icon is None:
            names = list(available_icons()) + list(ALIASES)
            close = difflib.get_close_matches(normalize(str(requested)), names, n=3)
            hint = f" Did you mean: {', '.join(close)}?" if close else ""
            problems.append(
                f"{where}: unknown icon {requested!r}.{hint} "
                "Run 'etiquettes --list-icons' to see them all."
            )
    elif label:
        # No explicit icon: infer one from the label when it matches a known
        # appliance. Staying icon-less is fine, so this never errors.
        icon = resolve_icon(label)

    return Module(icon=icon, label=label, location=location, color=color, size=size)


def _parse_rows(raw_rows, panel: Panel, problems: list[str]) -> list[list[Module]]:
    rows: list[list[Module]] = []
    for r, raw_row in enumerate(raw_rows, start=1):
        # Accept both `- [mod, mod]` and `- {modules: [mod, mod]}`.
        if isinstance(raw_row, dict) and "modules" in raw_row:
            raw_row = raw_row["modules"]
        if raw_row is None:
            raw_row = []
        if not isinstance(raw_row, list):
            problems.append(f"row {r}: expected a list of modules")
            continue

        modules = [
            _parse_module(raw, f"row {r}, module {m}", problems)
            for m, raw in enumerate(raw_row, start=1)
        ]
        used = sum(m.size for m in modules)

        limit = panel.modules_per_row
        if limit:
            if used > limit:
                problems.append(
                    f"row {r}: uses {used} module slots but 'modules_per_row' is {limit}"
                )
            else:
                modules += [Module() for _ in range(limit - used)]
                used = limit

        if used > MAX_MODULES_PER_ROW:
            problems.append(
                f"row {r}: {used} modules is {used * MODULE_W / 72 * 25.4:.0f} mm wide, "
                f"which does not fit an A4 landscape page (max {MAX_MODULES_PER_ROW})"
            )
        rows.append(modules)

    # Not an error: `-f 1.8cm` on an existing panel should still work, but the
    # dropped text must not disappear without a word.
    if panel.format in FORMATS_WITHOUT_LOCATION:
        dropped = sum(1 for row in rows for m in row if m.location)
        if dropped:
            panel.warnings.append(
                f"format {panel.format!r} has no location band: "
                f"{dropped} 'location' value(s) will not be printed"
            )
    return rows


def parse(data, format_override: str | None = None) -> Panel:
    """Build a Panel from parsed YAML.

    `format_override` (the CLI's -f flag) is applied *before* the rows are
    checked, so validation and warnings describe the format actually rendered.
    """
    problems: list[str] = []

    if data is None:
        raise PanelError(["the YAML file is empty"])
    if not isinstance(data, dict):
        raise PanelError([f"top level must be a mapping, got {type(data).__name__}"])

    unknown = set(data) - VALID_PANEL_KEYS
    if unknown:
        problems.append(
            f"unknown top-level key(s) {sorted(unknown)}; "
            f"valid keys are {sorted(VALID_PANEL_KEYS)}"
        )

    panel = Panel()
    panel.title = str(data.get("title") or "")
    panel.cut_marks = bool(data.get("cut_marks", True))

    fmt = str(format_override or data.get("format", "3cm"))
    if fmt not in FORMATS:
        problems.append(f"unknown format {fmt!r}; valid formats are {sorted(FORMATS)}")
    else:
        panel.format = fmt

    mpr = data.get("modules_per_row", 13)
    if mpr is None or mpr is False:
        panel.modules_per_row = None
    elif not isinstance(mpr, int) or isinstance(mpr, bool) or mpr < 1:
        problems.append(
            f"'modules_per_row' must be a positive integer or null, got {mpr!r}"
        )
    elif mpr > MAX_MODULES_PER_ROW:
        problems.append(
            f"'modules_per_row' is {mpr} but at most {MAX_MODULES_PER_ROW} "
            "modules fit across an A4 landscape page"
        )
    else:
        panel.modules_per_row = mpr

    raw_rows = data.get("rows")
    if not raw_rows:
        problems.append("'rows' is missing or empty: nothing to draw")
    elif not isinstance(raw_rows, list):
        problems.append(f"'rows' must be a list, got {type(raw_rows).__name__}")
    else:
        panel.rows = _parse_rows(raw_rows, panel, problems)

    if problems:
        raise PanelError(problems)
    return panel


def load(path: str | Path, format_override: str | None = None) -> Panel:
    text = Path(path).read_text(encoding="utf-8")
    try:
        data = yaml.safe_load(text)
    except yaml.YAMLError as exc:
        raise PanelError([f"invalid YAML: {exc}"]) from exc
    return parse(data, format_override=format_override)
