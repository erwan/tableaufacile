import re
from pathlib import Path

import pytest
import yaml
from pypdf import PdfReader
from reportlab.lib.units import mm

from etiquettes.cli import main
from etiquettes.panel import PanelError, normalize, parse, resolve_icon
from etiquettes.render import MODULE_W, render, strip_height

MINIMAL = {"rows": [[{"label": "Prise de courant"}]]}
ROOT = Path(__file__).resolve().parents[1]
SAMPLE_YAML = ROOT / "sample.yaml"
SAMPLE_18_YAML = ROOT / "sample-1.8cm.yaml"


def test_module_pitch_is_18mm():
    assert MODULE_W == 18 * mm


@pytest.mark.parametrize(
    "fmt,expected_mm", [("1.8cm", 18), ("3cm", 30), ("3cm-app", 30), ("5cm", 50)]
)
def test_strip_heights(fmt, expected_mm):
    assert strip_height(fmt) == pytest.approx(expected_mm * mm)


@pytest.mark.parametrize(
    "name,stem",
    [
        ("Interrupteur différentiel", "interrupteur-differentiel"),
        ("interrupteur differentiel", "interrupteur-differentiel"),
        ("ID", "interrupteur-differentiel"),
        ("Prise de courant", "prise"),
        ("Éclairage", "eclairage"),
        ("Télérupteur", "eclairage"),
        ("Chauffage", "radiateur"),
        ("Contacteur HP/HC", "contacteur-hphc"),
        ("Plaque de cuisson", "plaque-cuisson"),
        ("VMC", "vmc"),
    ],
)
def test_icon_resolution(name, stem):
    assert resolve_icon(name) == stem


def test_unknown_icon_resolves_to_none():
    assert resolve_icon("nonexistent-appliance") is None


def test_normalize_strips_accents_and_punctuation():
    assert normalize("Contacteur HP/HC") == "contacteur-hp-hc"


def test_icon_inferred_from_label():
    panel = parse(MINIMAL)
    assert panel.rows[0][0].icon == "prise"


def test_bare_string_module_is_a_label():
    panel = parse({"rows": [["Éclairage"]], "modules_per_row": None})
    module = panel.rows[0][0]
    assert (module.label, module.icon) == ("Éclairage", "eclairage")


def test_rows_are_padded_to_modules_per_row():
    panel = parse({"rows": [[{"label": "A", "size": 2}]], "modules_per_row": 13})
    assert sum(m.size for m in panel.rows[0]) == 13


def test_modules_per_row_null_keeps_row_as_written():
    panel = parse({"rows": [[{"label": "A"}]], "modules_per_row": None})
    assert len(panel.rows[0]) == 1


def test_blank_modules_have_no_icon_or_text():
    panel = parse({"rows": [[{}, None]], "modules_per_row": None})
    assert all(not m.icon and not m.label and not m.location for m in panel.rows[0])


@pytest.mark.parametrize(
    "data,fragment",
    [
        ({"rows": [[{"icon": "prize"}]]}, "unknown icon"),
        ({"rows": [[{"label": "A", "color": "turquoise"}]]}, "unknown color"),
        ({"rows": [[{"label": "A", "size": 0}]]}, "must be an integer"),
        ({"rows": [[{"label": "A", "taille": 2}]]}, "unknown key"),
        ({"rows": [], "format": "3cm"}, "nothing to draw"),
        ({"rows": [[{"label": "A"}]], "format": "4cm"}, "unknown format"),
        ({"rows": [[{"label": "A"}]], "wat": 1}, "unknown top-level key"),
        ({"rows": [[{"label": "A", "size": 20}]], "modules_per_row": None}, "A4"),
    ],
)
def test_validation_errors(data, fragment):
    with pytest.raises(PanelError) as excinfo:
        parse(data)
    assert any(fragment in p for p in excinfo.value.problems)


def test_unknown_icon_suggests_a_close_match():
    with pytest.raises(PanelError) as excinfo:
        parse({"rows": [[{"icon": "prize"}]]})
    assert "Did you mean: prise?" in "\n".join(excinfo.value.problems)


def test_all_errors_are_reported_at_once():
    with pytest.raises(PanelError) as excinfo:
        parse({"rows": [[{"icon": "zzz", "color": "zzz", "size": 0}]]})
    assert len(excinfo.value.problems) == 3


def test_hex_colors_are_accepted():
    panel = parse({"rows": [[{"label": "A", "color": "#1a2b3c"}]]})
    assert panel.rows[0][0].color == "#1a2b3c"


def _rect_widths_mm(pdf_path):
    data = PdfReader(pdf_path).pages[0].get_contents().get_data().decode("latin-1")
    return {
        round(float(m.group(3)) / mm, 3)
        for m in re.finditer(r"([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) re", data)
    }


def test_rendered_geometry_is_exact(tmp_path):
    panel = parse(
        {
            "rows": [
                [
                    {"label": "A", "location": "x", "size": 2},
                    {"label": "B", "location": "y"},
                ]
            ],
            "modules_per_row": 13,
        }
    )
    out = tmp_path / "p.pdf"
    assert render(panel, out) == 1

    reader = PdfReader(str(out))
    box = reader.pages[0].mediabox
    assert (round(float(box.width) / mm), round(float(box.height) / mm)) == (297, 210)

    widths = _rect_widths_mm(str(out))
    assert 18.0 in widths  # single module
    assert 36.0 in widths  # double module
    assert 234.0 in widths  # 13-module cut outline


def _drawn_font_sizes(pdf_path):
    """One font size per text block drawn, in page order.

    Each block sets the font once and then shows one or more lines, so a size
    is recorded on the first `Tj` after each `Tf`. reportlab opens the page
    with `BT /F1 12 Tf ... ET` and no `Tj`, so that default is skipped, and a
    wrapped label still counts once rather than once per line.
    """
    data = PdfReader(pdf_path).pages[0].get_contents().get_data().decode("latin-1")
    sizes, pending = [], None
    for match in re.finditer(r"/\w+\s+([\d.]+)\s+Tf|\)\s*Tj", data):
        if match.group(1) is not None:
            pending = float(match.group(1))
        elif pending is not None:
            sizes.append(pending)
            pending = None
    return sizes


def _render_labels(tmp_path, modules, fmt="3cm"):
    panel = parse({"format": fmt, "modules_per_row": None, "rows": [modules]})
    out = tmp_path / "p.pdf"
    render(panel, out)
    return _drawn_font_sizes(str(out))


def test_labels_are_sized_per_cell_not_per_row(tmp_path):
    """A long neighbour must not shrink a short label."""
    short, long_ = _render_labels(
        tmp_path, [{"label": "Four"}, {"label": "Interrupteur différentiel"}]
    )
    assert short > long_, f"expected independent sizes, got {short} and {long_}"


def test_a_short_label_keeps_its_size_whatever_the_neighbour(tmp_path):
    alone = _render_labels(tmp_path, [{"label": "Four"}])[0]
    with_neighbour = _render_labels(
        tmp_path, [{"label": "Four"}, {"label": "Interrupteur différentiel"}]
    )[0]
    assert alone == with_neighbour


def test_a_double_module_sizes_its_label_larger(tmp_path):
    narrow, wide = _render_labels(
        tmp_path,
        [{"label": "Lave vaisselle"}, {"label": "Lave vaisselle", "size": 2}],
    )
    assert wide > narrow, f"double module should fit larger text: {wide} vs {narrow}"


def test_locations_are_also_sized_per_cell(tmp_path):
    # The 13 mm location band is roomy, so the long value needs three wrapped
    # lines before it is forced below 9 pt.
    short, long_ = _render_labels(
        tmp_path,
        [
            {"location": "WC", "color": "bleu"},
            {"location": "Salle de bain Couloir Palier étage", "color": "bleu"},
        ],
    )
    assert short > long_


def test_font_size_stays_within_bounds(tmp_path):
    sizes = _render_labels(
        tmp_path,
        [{"label": "Four"}, {"label": "Antidisestablishmentarianismesque"}],
    )
    assert max(sizes) <= 9.0
    assert min(sizes) >= 4.0


def _rects_mm(pdf_path):
    data = PdfReader(pdf_path).pages[0].get_contents().get_data().decode("latin-1")
    return [
        tuple(round(float(v) / mm, 2) for v in m.groups())
        for m in re.finditer(r"([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+) re", data)
    ]


def test_narrow_format_paints_the_label_band_not_a_location_band(tmp_path):
    panel = parse(
        {"format": "1.8cm", "rows": [[{"label": "Prises", "color": "bleu"}]]},
    )
    out = tmp_path / "p.pdf"
    render(panel, out)

    rects = _rects_mm(str(out))
    heights = {r[3] for r in rects}
    assert 8.0 in heights, "label band was not filled with the module colour"
    assert 13.0 not in heights and 22.0 not in heights, "a location band was drawn"

    # The filled label band must sit flush with the bottom of the 18 mm strip.
    outline = next(r for r in rects if r[3] == 18.0)
    band = next(r for r in rects if r[3] == 8.0)
    assert band[1] == pytest.approx(outline[1])


def test_narrow_format_leaves_uncoloured_modules_unpainted(tmp_path):
    panel = parse({"format": "1.8cm", "rows": [[{"label": "Disjoncteur"}]]})
    out = tmp_path / "p.pdf"
    render(panel, out)
    assert 8.0 not in {r[3] for r in _rects_mm(str(out))}


@pytest.mark.parametrize("fmt", ["1.8cm", "3cm-app"])
def test_formats_without_a_location_band_warn_instead_of_failing(fmt):
    panel = parse(
        {
            "format": fmt,
            "modules_per_row": None,
            "rows": [[{"label": "A", "location": "Cuisine"}, {"label": "B"}]],
        }
    )
    assert len(panel.warnings) == 1
    assert "no location band" in panel.warnings[0]
    assert "1 'location' value(s)" in panel.warnings[0]


def test_formats_with_a_location_band_do_not_warn():
    panel = parse({"rows": [[{"label": "A", "location": "Cuisine"}]]})
    assert panel.warnings == []


def test_format_override_is_validated_before_the_rows():
    """-f must be applied early, or its warnings never fire."""
    data = {"format": "3cm", "rows": [[{"label": "A", "location": "Cuisine"}]]}
    assert parse(data).warnings == []
    assert parse(data, format_override="1.8cm").warnings != []


def test_no_cut_marks_removes_the_row_outline(tmp_path):
    panel = parse({"rows": [[{"label": "A", "location": "x"}]]})
    panel.cut_marks = False
    out = tmp_path / "p.pdf"
    render(panel, out)
    assert 234.0 not in _rect_widths_mm(str(out))


def test_long_rows_paginate(tmp_path):
    panel = parse({"rows": [[{"label": "A"}] for _ in range(12)], "format": "5cm"})
    out = tmp_path / "p.pdf"
    pages = render(panel, out)
    assert pages == len(PdfReader(str(out)).pages) > 1


def test_cli_end_to_end(tmp_path, capsys):
    src = tmp_path / "panel.yaml"
    src.write_text(
        "rows:\n  - - label: Prise de courant\n      location: Cuisine\n      color: bleu\n",
        encoding="utf-8",
    )
    assert main([str(src)]) == 0
    assert (tmp_path / "panel.pdf").is_file()
    assert "1 row(s)" in capsys.readouterr().out


@pytest.mark.parametrize("sample", [SAMPLE_YAML, SAMPLE_18_YAML], ids=lambda p: p.name)
def test_bundled_samples_are_valid_and_render(sample, tmp_path):
    """The examples at the repository root must never go stale."""
    out = tmp_path / "sample.pdf"
    assert main([str(sample), "-o", str(out)]) == 0
    assert out.is_file()


@pytest.mark.parametrize("sample", [SAMPLE_YAML, SAMPLE_18_YAML], ids=lambda p: p.name)
def test_bundled_samples_exercise_the_documented_features(sample):
    panel = parse(yaml.safe_load(sample.read_text(encoding="utf-8")))
    modules = [m for row in panel.rows for m in row]
    assert any(m.size == 2 for m in modules), "no double module"
    assert any(m.color and m.color.startswith("#") for m in modules), "no hex colour"
    assert any(not m.icon and not m.label for m in modules), "no blank module"
    assert all(m.icon or not m.label for m in modules), "a label resolved to no icon"


def test_default_sample_shows_multi_line_locations():
    panel = parse(yaml.safe_load(SAMPLE_YAML.read_text(encoding="utf-8")))
    assert any("\n" in m.location for row in panel.rows for m in row)


def test_narrow_sample_has_no_locations_and_needs_no_warning():
    """sample-1.8cm.yaml must model the format correctly, not just render."""
    panel = parse(yaml.safe_load(SAMPLE_18_YAML.read_text(encoding="utf-8")))
    assert panel.format == "1.8cm"
    assert not any(m.location for row in panel.rows for m in row)
    assert panel.warnings == []
    modules = [m for row in panel.rows for m in row if m.label]
    assert any(m.color for m in modules), "no coloured label"
    assert any(not m.color for m in modules), "no plain label to contrast with"


def test_cli_reports_errors_and_writes_nothing(tmp_path, capsys):
    src = tmp_path / "bad.yaml"
    src.write_text("rows:\n  - - icon: nope\n", encoding="utf-8")
    assert main([str(src)]) == 2
    assert "unknown icon" in capsys.readouterr().err
    assert not (tmp_path / "bad.pdf").exists()


def test_cli_missing_file():
    assert main(["/nonexistent/panel.yaml"]) == 2


def test_cli_requires_input():
    assert main([]) == 2


def test_cli_format_override(tmp_path, capsys):
    src = tmp_path / "p.yaml"
    src.write_text("rows:\n  - - Prise de courant\n", encoding="utf-8")
    assert main([str(src), "-f", "5cm"]) == 0
    assert "50 mm high" in capsys.readouterr().out


def test_cli_reports_the_dropped_location_warning(tmp_path, capsys):
    src = tmp_path / "p.yaml"
    src.write_text(
        "rows:\n  - - label: Prise\n      location: Cuisine\n", encoding="utf-8"
    )
    assert main([str(src), "-f", "1.8cm", "-o", str(tmp_path / "p.pdf")]) == 0
    captured = capsys.readouterr()
    assert "warning" in captured.err and "no location band" in captured.err
    assert "18 mm high" in captured.out
    assert (tmp_path / "p.pdf").is_file(), "a warning must not stop the render"
