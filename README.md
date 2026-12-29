# etiquettes

Generate a printable PDF of labels for a French electric panel (*tableau
électrique*) from a YAML description.

You describe each row of your panel — icon, label, location, colour, module
width — and get an A4 landscape PDF with strips you print at 100 %, cut out and
stick onto the panel.

Labels use the standard DIN pitch: **one module is exactly 18 mm wide**, so the
strips line up with the breakers.

```
┌────────┬────────┬────────┬────────┐
│   ⏻    │  🔌    │  💡    │   🚗   │   ← icon band
│Inter.  │ Prise  │Éclair. │Chargeur│   ← label band  (black on white)
│ diff.  │        │        │        │
├────────┼────────┼────────┼────────┤
│Type A  │Cuisine │ Salon  │ Garage │   ← location band (white on colour)
└────────┴────────┴────────┴────────┘
```

## Run it without installing

The repository ships a self-contained launcher. Clone and go:

```sh
cp sample.yaml panel.yaml
./etiquettes panel.yaml -o panel.pdf
```

It is a [PEP 723](https://peps.python.org/pep-0723/) script: [uv](https://docs.astral.sh/uv/)
reads the dependency list from its header, provisions them in a cached
environment and runs the code straight from `src/`. No virtualenv, no install
step, nothing written into the checkout.

If you already have `pyyaml` and `reportlab` available, plain Python works too:

```sh
python etiquettes panel.yaml
```

## Install

```sh
uv tool install .
# or
pipx install .
```

Then drop the `./` and use `etiquettes` from anywhere.

Requires Python 3.11+. Dependencies: `pyyaml`, `reportlab`.

## Usage

```sh
cp sample.yaml panel.yaml            # start from a working example
$EDITOR panel.yaml                   # describe your own panel
etiquettes panel.yaml -o panel.pdf   # generate
```

Two commented, ready-to-render examples sit at the root of this repository:
[`sample.yaml`](sample.yaml) (a four-row panel in the default `3cm` format) and
[`sample-1.8cm.yaml`](sample-1.8cm.yaml) (the short `1.8cm` format, with colour
on the labels).

Every command below also works as `./etiquettes …` from the checkout.

| Command | Effect |
| --- | --- |
| `etiquettes panel.yaml` | Write `panel.pdf` next to the input |
| `etiquettes panel.yaml -o out.pdf` | Choose the output path |
| `etiquettes panel.yaml -f 5cm` | Override the label height |
| `etiquettes panel.yaml --no-cut-marks` | Drop the cutting guides |
| `etiquettes --list-icons` | List every icon and its accepted aliases |

Validation errors are reported all at once, with the offending row and module,
and the tool exits with status `2` without writing a PDF.

## YAML reference

### Top level

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `rows` | list | *required* | List of rows, each a list of modules |
| `format` | `1.8cm` \| `3cm` \| `3cm-app` \| `5cm` | `3cm` | Label height |
| `modules_per_row` | int \| `null` | `13` | Pad each row with blanks to this width. `null` keeps rows as written |
| `cut_marks` | bool | `true` | Draw cutting guides and corner ticks |
| `title` | string | — | PDF document title (not printed on the labels) |

### Module

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `label` | string | `""` | Text under the icon. Black on white, or white on `color` in `1.8cm` |
| `location` | string | `""` | Text in the coloured band. `\n` forces a line break. Not printed by `1.8cm` or `3cm-app` |
| `icon` | string | inferred from `label` | Icon name or French appliance name |
| `color` | name \| `#rrggbb` | `#666666` | Colour of the location band — or of the label band in `1.8cm` |
| `size` | int ≥ 1 | `1` | Module width. `2` is a double module |

Icon inference is silent: if `label` does not match a known appliance the
module simply gets no icon. Custom labels such as `Prises Cuisine` therefore
need an explicit `icon:` key. An `icon:` you *do* spell out is validated, and a
typo is an error with a suggestion.

A module can also be written as a bare string, which is shorthand for `label`
(the icon is inferred, no colour band is drawn):

```yaml
rows:
  - - Interrupteur différentiel
    - Prise de courant
```

An empty module — a gap in the panel — is `{}` or `null`. Rows are padded with
these automatically up to `modules_per_row`.

Each text cell is sized on its own: it starts at 9 pt and shrinks only as far
as that cell needs, down to 4 pt, word-wrapping as it goes. A short label stays
large even when a long one sits beside it, and a `size: 2` module uses its
extra width to keep the text bigger.

### Example

```yaml
format: 3cm
modules_per_row: 13
rows:
  - - label: Interrupteur différentiel
      location: Type A 30mA
      size: 2
    - label: Plaque de cuisson
      location: Cuisine
      color: rouge
    - label: Prise de courant
      location: "Cuisine\nCellier"
      color: bleu
    - {}                     # unused slot
```

See [`sample.yaml`](sample.yaml) for a complete four-row panel.

## Formats

| `format` | Icon | Label | Location | Total height | Use for |
| --- | --- | --- | --- | --- | --- |
| `1.8cm` | 10 mm | 8 mm | — | **18 mm** | Shallow label slots; colour moves onto the label |
| `3cm` | 10 mm | 7 mm | 13 mm | **30 mm** | Modern panels (Resi9, Drivia, Lexman) |
| `3cm-app` | 18 mm | 12 mm | — | **30 mm** | Modern panels, big icon, no location band |
| `5cm` | 18 mm | 10 mm | 22 mm | **50 mm** | Older panels with a taller label slot |

Measure the label slot on your panel before choosing.

### The `1.8cm` format

Shorter than `3cm`, for panels with a shallow label window. There is no
location band, so `color` fills the **label** band instead — white bold text on
colour, and plain black on white for modules with no `color`:

```yaml
format: 1.8cm
rows:
  - - {icon: prise, label: Prises Cuisine, color: bleu}
    - {icon: eclairage, label: Lum. Salon, color: vert}
    - {icon: disjoncteur, label: Disjoncteur tête}   # no colour: black on white
```

Fold the room into `label`, since `location` is not printed — a panel that
still carries `location` values renders fine but warns:

```
etiquettes: warning: format '1.8cm' has no location band: 25 'location' value(s) will not be printed
```

The same warning applies to `3cm-app`. See [`sample-1.8cm.yaml`](sample-1.8cm.yaml)
for a complete panel.

## Colours

Named colours for the `color` key, taken from the reference site:

| Name | Hex | | Name | Hex |
| --- | --- | --- | --- | --- |
| `gris` (default) | `#666666` | | `vert` | `#2F8125` |
| `bleu` | `#186b9c` | | `marron` | `#9C4918` |
| `ocre` | `#e49d21` | | `orange` | `#ff7100` |
| `violet` | `#772581` | | `bleuvert` | `#2dacb7` |
| `rouge` | `#cc0000` | | | |

Any `#rrggbb` value is accepted too. A common convention is one colour per
circuit type (sockets blue, lighting green, heating orange…) or one colour per
room.

## Icons

31 icons are bundled. Names are matched **case- and accent-insensitively**, and
punctuation is ignored, so `Interrupteur différentiel`, `interrupteur
differentiel` and `interrupteur-differentiel` are the same icon. When `icon` is
omitted, the `label` is used to look one up.

| Icon | Also accepted as |
| --- | --- |
| `chargeur-voiture` | Chargeur de voiture, Chargeur véhicule électrique |
| `chaudiere` | Chaudière |
| `chauffe-eau` | Chauffe eau, Eau chaude, Ballon d'eau chaude |
| `climatiseur` | Climatiseur, Clim |
| `congelateur` | Congélateur, Congélo |
| `contacteur-hphc` | Contacteur HP/HC, Contacteur heures creuses |
| `contacteur-jour-nuit` | Contacteur jour/nuit |
| `contacteur-jour-nuit2` | variant |
| `disjoncteur` | Disjoncteur |
| `eclairage` | Éclairage, Télérupteur, Lumière |
| `empty` | blank plate |
| `four` | Four |
| `hotte` | Hotte |
| `interphone` | Interphone |
| `interrupteur-differentiel` | Interrupteur différentiel, Différentiel, ID |
| `lave-linge` | Lave linge |
| `lave-vaisselle` | Lave vaisselle |
| `micro-ondes` | Micro ondes |
| `none` | Vide, Libre, Aucun |
| `parafoudre` | Parafoudre |
| `plaque-cuisson` | Plaque de cuisson |
| `prise` | Prise de courant, Prise 20A |
| `prise-terre` | Prise de terre |
| `radiateur` | Radiateur, Chauffage, Convecteur, Sèche-serviette |
| `refrigerateur` | Réfrigérateur, Frigo |
| `refrigerateur2` | variant |
| `seche-linge` | Sèche linge |
| `smart-home` | Smart Home, Domotique |
| `sonnerie` | Sonnerie, Sonnette, Carillon |
| `vmc` | VMC |
| `volets` | Volets, Volet roulant |

`etiquettes --list-icons` prints this list from the installed package.

## Printing

1. Open the PDF and print on **A4, landscape**.
2. Set scaling to **100 % / "Actual size"**. Turn *fit to page* and *shrink
   oversized pages* **off** — otherwise the 18 mm pitch is lost and the labels
   will not line up.
3. Check with a ruler: one module must measure 18 mm, a 13-module row 234 mm.
4. Cut along the grey guides (corner ticks mark the exact strip edges).
5. Optionally laminate, or cover with transparent tape, before fitting the
   strip under the panel's label window.

Thicker paper (120–160 g/m²) holds up much better than plain 80 g/m².

## Development

```sh
uv sync --no-install-project   # dependencies only, package stays uninstalled
uv run --no-sync pytest        # 45 tests
uv run --no-sync ruff check src tests
uv run --no-sync ruff format src tests
```

`pytest` is configured with `pythonpath = ["src"]`, so the tests run against
the working tree without an install step.

The layout is defined in one place, `src/etiquettes/render.py`: `MODULE_W` is
the 18 mm pitch, `FORMATS` the band heights, `COLORS` the palette.

`./etiquettes` duplicates the runtime dependencies in its PEP 723 header;
`tests/test_runner.py` fails if they drift from `pyproject.toml`.

## Credits and licensing

The icons come from
[qlefevre/etiquettes-tableau-electrique](https://github.com/qlefevre/etiquettes-tableau-electrique),
whose footer states they are *"fournies ou inspirées de
[icons8.com](https://icons8.com/icon/set/household/ios)"*. The band colours and
the millimetre geometry are taken from that project's print stylesheet.

> **Note:** the upstream repository ships **no LICENSE file**, so the
> redistribution terms for the bundled PNGs are unclear. Icons8's free tier
> requires attribution. Clear this up before using this tool commercially or
> republishing the icons.

The code in this repository is MIT licensed.
