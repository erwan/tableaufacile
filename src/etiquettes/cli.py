"""Command line interface."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from reportlab.lib.units import mm

from .panel import ALIASES, PanelError, available_icons, load
from .render import COLORS, FORMATS, render, strip_height


def _print_icons() -> None:
    reverse: dict[str, list[str]] = {}
    for alias, stem in ALIASES.items():
        reverse.setdefault(stem, []).append(alias)

    print(f"{len(available_icons())} icons available:\n")
    for stem in available_icons():
        extra = ", ".join(sorted(reverse.get(stem, [])))
        print(f"  {stem:<28} {extra}" if extra else f"  {stem}")
    print(
        "\nAny name is matched case- and accent-insensitively, so "
        "'Interrupteur différentiel'\nresolves to 'interrupteur-differentiel'."
    )
    print(f"\nColors: {', '.join(sorted(COLORS))}, or any #rrggbb value.")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="etiquettes",
        description="Generate a printable PDF of labels for a French electric panel.",
        epilog="Print the PDF at 100%% scale ('Actual size'), never 'fit to page'.",
    )
    p.add_argument("input", nargs="?", help="YAML panel description")
    p.add_argument("-o", "--output", help="output PDF (default: <input>.pdf)")
    p.add_argument(
        "-f",
        "--format",
        choices=sorted(FORMATS),
        help="override the label height set in the YAML file",
    )
    p.add_argument(
        "--no-cut-marks",
        action="store_true",
        help="omit the cutting guides around each strip",
    )
    p.add_argument(
        "--list-icons", action="store_true", help="list available icons and exit"
    )
    return p


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    if args.list_icons:
        _print_icons()
        return 0

    if not args.input:
        build_parser().print_usage(sys.stderr)
        print(
            "etiquettes: error: an input YAML file is required "
            "(copy sample.yaml to get started, or try --list-icons)",
            file=sys.stderr,
        )
        return 2

    src = Path(args.input)
    if not src.is_file():
        print(f"etiquettes: error: no such file: {src}", file=sys.stderr)
        return 2

    try:
        panel = load(src, format_override=args.format)
    except PanelError as exc:
        print(f"etiquettes: {len(exc.problems)} problem(s) in {src}:", file=sys.stderr)
        for problem in exc.problems:
            print(f"  - {problem}", file=sys.stderr)
        return 2

    for warning in panel.warnings:
        print(f"etiquettes: warning: {warning}", file=sys.stderr)

    if args.no_cut_marks:
        panel.cut_marks = False

    out = Path(args.output) if args.output else src.with_suffix(".pdf")
    pages = render(panel, out)

    modules = sum(len(row) for row in panel.rows)
    height_mm = strip_height(panel.format) / mm
    print(
        f"{out}: {len(panel.rows)} row(s), {modules} modules, "
        f"{panel.format} labels ({height_mm:.0f} mm high), {pages} page(s)."
    )
    print("Print at 100% scale — a module must measure exactly 18 mm.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
