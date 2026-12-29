import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { afterEach, describe, expect, it } from "vitest";
import { parse as parseYamlRaw } from "yaml";

import { main, type CliIO } from "../src/cli.js";
import {
  AVAILABLE_ICONS,
  ICON_CATALOG,
  ICON_CATEGORIES,
  getIconPath,
  normalize,
  resolveIcon,
} from "../src/icons.js";
import { renderToFile } from "../src/node.js";
import { PanelError, parse } from "../src/panel.js";
import { MM, MODULE_W, renderPdf, stripHeight, type FormatName } from "../src/render.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SAMPLE_YAML = path.join(ROOT, "sample.yaml");
const SAMPLE_18_YAML = path.join(ROOT, "sample-1.8cm.yaml");
const MINIMAL = { rows: [[{ label: "Prise de courant" }]] };

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "etiquettes-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

function captureIO(): { io: CliIO; out: () => string; err: () => string } {
  const outLines: string[] = [];
  const errLines: string[] = [];
  return {
    io: {
      stdout: (line) => outLines.push(line),
      stderr: (line) => errLines.push(line),
    },
    out: () => outLines.join("\n"),
    err: () => errLines.join("\n"),
  };
}

async function getPageContentStream(pdfPath: string, pageIndex = 0): Promise<string> {
  const bytes = readFileSync(pdfPath);
  const doc = await PDFDocument.load(bytes);
  const page = doc.getPage(pageIndex);
  const contents = doc.context.lookup(page.node.Contents());
  const chunks: string[] = [];

  const decodeStream = (stream: PDFRawStream): string => {
    const filter = stream.dict.get(PDFName.of("Filter"));
    const raw = stream.contents;
    if (filter && filter.toString().includes("FlateDecode")) {
      return inflateSync(raw).toString("latin1");
    }
    return Buffer.from(raw).toString("latin1");
  };

  if (contents instanceof PDFRawStream) {
    chunks.push(decodeStream(contents));
  } else if (contents && "size" in contents) {
    // PDFArray of streams
    const arr = contents as unknown as {
      size(): number;
      get(i: number): unknown;
    };
    for (let i = 0; i < arr.size(); i++) {
      const ref = arr.get(i);
      const resolved = doc.context.lookup(ref as never);
      if (resolved instanceof PDFRawStream) {
        chunks.push(decodeStream(resolved));
      }
    }
  }
  return chunks.join("\n");
}

/**
 * Extract rectangles drawn by pdf-lib (`x y m ... l ... l ... l h` or `x y w h re`),
 * returned as `[x, y, width, height]` in millimetres.
 */
async function rectsMm(pdfPath: string): Promise<Array<[number, number, number, number]>> {
  const data = await getPageContentStream(pdfPath);
  const rects: Array<[number, number, number, number]> = [];

  // Standard `re` operator
  for (const m of data.matchAll(
    /([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)\s+re\b/g,
  )) {
    rects.push([
      Number((Number(m[1]) / MM).toFixed(2)),
      Number((Number(m[2]) / MM).toFixed(2)),
      Number((Number(m[3]) / MM).toFixed(2)),
      Number((Number(m[4]) / MM).toFixed(2)),
    ]);
  }

  // pdf-lib drawRectangle uses `0 0 m 0 h l w h l w 0 l h` inside a `1 0 0 1 x y cm` matrix
  const cmRectRe =
    /1 0 0 1 ([\d.-]+) ([\d.-]+) cm[\s\S]*?0 0 m\s+0 ([\d.-]+) l\s+([\d.-]+) [\d.-]+ l\s+[\d.-]+ 0 l\s+h/g;
  for (const m of data.matchAll(cmRectRe)) {
    rects.push([
      Number((Number(m[1]) / MM).toFixed(2)),
      Number((Number(m[2]) / MM).toFixed(2)),
      Number((Number(m[4]) / MM).toFixed(2)),
      Number((Number(m[3]) / MM).toFixed(2)),
    ]);
  }

  return rects;
}

async function rectWidthsMm(pdfPath: string): Promise<Set<number>> {
  const rects = await rectsMm(pdfPath);
  return new Set(rects.map((r) => Number(r[2].toFixed(3))));
}

/**
 * Extract font sizes used for drawn text lines in page order.
 * Consecutive lines of the same wrapped text block share the same font size,
 * so we group by text block (each `drawText` in pdf-lib emits `BT ... /Fn size Tf ... Tj ET`).
 * To match the original test semantics (one size per text block), we return
 * the font size of each module's rendered text by passing single-line/multi-line
 * modules and reading each `Tf` followed by `Tj`.
 */
async function drawnFontSizes(pdfPath: string): Promise<number[]> {
  const data = await getPageContentStream(pdfPath);
  const sizes: number[] = [];
  let pending: number | null = null;
  for (const m of data.matchAll(/\/[\w-]+\s+([\d.]+)\s+Tf|(?:[)>])\s*Tj/g)) {
    if (m[1] !== undefined) {
      pending = Number(m[1]);
    } else if (pending !== null) {
      sizes.push(pending);
      pending = null;
    }
  }
  return sizes;
}

async function renderLabels(
  modules: unknown[],
  fmt: FormatName = "3cm",
): Promise<number[]> {
  const dir = makeTempDir();
  const panel = parse({ format: fmt, modules_per_row: null, rows: [modules] });
  const out = path.join(dir, "p.pdf");
  await renderToFile(panel, out);
  return drawnFontSizes(out);
}

describe("geometry and formats", () => {
  it("module pitch is 18 mm", () => {
    expect(MODULE_W).toBeCloseTo(18 * MM, 6);
  });

  it.each<[FormatName, number]>([
    ["1.8cm", 18],
    ["3cm", 30],
    ["3cm-app", 30],
    ["5cm", 50],
  ])("strip height for %s is %d mm", (fmt, expectedMm) => {
    expect(stripHeight(fmt)).toBeCloseTo(expectedMm * MM, 6);
  });
});

describe("icons and normalisation", () => {
  it("every icon in AVAILABLE_ICONS has a valid SVG path and category", () => {
    const categoryIds = new Set(ICON_CATEGORIES.map((c) => c.id));
    expect(AVAILABLE_ICONS.length).toBeGreaterThanOrEqual(80);
    expect(ICON_CATALOG).toHaveLength(AVAILABLE_ICONS.length);

    for (const entry of ICON_CATALOG) {
      expect(categoryIds.has(entry.category)).toBe(true);
      const p = getIconPath(entry.id);
      if (entry.id === "none") {
        expect(p).toBe("");
      } else {
        expect(p.length).toBeGreaterThan(10);
      }
    }
  });

  it("renders every bundled icon to PDF without error", async () => {
    const rows = [];
    for (let i = 0; i < AVAILABLE_ICONS.length; i += 13) {
      rows.push(
        AVAILABLE_ICONS.slice(i, i + 13).map((icon) => ({
          icon,
          label: icon,
        })),
      );
    }
    const panel = parse({ rows, modules_per_row: null });
    const { bytes, pages } = await renderPdf(panel);
    expect(pages).toBeGreaterThanOrEqual(1);
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });

  it.each<[string, string]>([
    ["Interrupteur différentiel", "interrupteur-differentiel"],
    ["interrupteur differentiel", "interrupteur-differentiel"],
    ["ID", "interrupteur-differentiel"],
    ["Prise de courant", "prise"],
    ["Éclairage", "eclairage"],
    ["Télérupteur", "telerupteur"],
    ["Chauffage", "radiateur"],
    ["Sèche-serviettes", "seche-serviette"],
    ["Contacteur HP/HC", "contacteur-hphc"],
    ["Plaque de cuisson", "plaque-cuisson"],
    ["VMC", "vmc"],
    ["Pompe à chaleur", "pompe-a-chaleur"],
    ["PAC", "pompe-a-chaleur"],
    ["Panneaux solaires", "solaire"],
    ["Portail électrique", "portail"],
    ["Box internet", "box-internet"],
    ["Linky", "compteur"],
  ])("resolves %s -> %s", (name, stem) => {
    expect(resolveIcon(name)).toBe(stem);
  });

  it("unknown icon resolves to null", () => {
    expect(resolveIcon("nonexistent-appliance")).toBeNull();
  });

  it("normalize strips accents and punctuation", () => {
    expect(normalize("Contacteur HP/HC")).toBe("contacteur-hp-hc");
  });
});

describe("panel parsing and validation", () => {
  it("infers icon from label", () => {
    const panel = parse(MINIMAL);
    expect(panel.rows[0]?.[0]?.icon).toBe("prise");
  });

  it("bare string module is a label", () => {
    const panel = parse({ rows: [["Éclairage"]], modules_per_row: null });
    const mod = panel.rows[0]?.[0];
    expect(mod?.label).toBe("Éclairage");
    expect(mod?.icon).toBe("eclairage");
  });

  it("pads rows to modules_per_row", () => {
    const panel = parse({
      rows: [[{ label: "A", size: 2 }]],
      modules_per_row: 13,
    });
    const total = panel.rows[0]?.reduce((s, m) => s + m.size, 0);
    expect(total).toBe(13);
  });

  it("modules_per_row null keeps row as written", () => {
    const panel = parse({ rows: [[{ label: "A" }]], modules_per_row: null });
    expect(panel.rows[0]).toHaveLength(1);
  });

  it("blank modules have no icon or text", () => {
    const panel = parse({ rows: [[{}, null]], modules_per_row: null });
    for (const m of panel.rows[0] ?? []) {
      expect(m.icon).toBeNull();
      expect(m.label).toBe("");
      expect(m.location).toBe("");
    }
  });

  it.each<[unknown, string]>([
    [{ rows: [[{ icon: "prize" }]] }, "unknown icon"],
    [{ rows: [[{ label: "A", color: "turquoise" }]] }, "unknown color"],
    [{ rows: [[{ label: "A", size: 0 }]] }, "must be an integer"],
    [{ rows: [[{ label: "A", taille: 2 }]] }, "unknown key"],
    [{ rows: [], format: "3cm" }, "nothing to draw"],
    [{ rows: [[{ label: "A" }]], format: "4cm" }, "unknown format"],
    [{ rows: [[{ label: "A" }]], wat: 1 }, "unknown top-level key"],
    [{ rows: [[{ label: "A", size: 20 }]], modules_per_row: null }, "A4"],
  ])("reports validation error matching %s", (data, fragment) => {
    let caught: unknown;
    try {
      parse(data);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(PanelError);
    expect(
      (caught as PanelError).problems.some((p) => p.includes(fragment)),
    ).toBe(true);
  });

  it("unknown icon suggests a close match", () => {
    let caught: unknown;
    try {
      parse({ rows: [[{ icon: "prize" }]] });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(PanelError);
    expect((caught as PanelError).problems.join("\n")).toContain(
      "Did you mean: prise",
    );
  });

  it("reports all errors at once", () => {
    let caught: unknown;
    try {
      parse({ rows: [[{ icon: "zzz", color: "zzz", size: 0 }]] });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(PanelError);
    expect((caught as PanelError).problems).toHaveLength(3);
  });

  it("accepts hex colors", () => {
    const panel = parse({ rows: [[{ label: "A", color: "#1a2b3c" }]] });
    expect(panel.rows[0]?.[0]?.color).toBe("#1a2b3c");
  });

  it.each<FormatName>(["1.8cm", "3cm-app"])(
    "format %s without a location band warns instead of failing",
    (fmt) => {
      const panel = parse({
        format: fmt,
        modules_per_row: null,
        rows: [[{ label: "A", location: "Cuisine" }, { label: "B" }]],
      });
      expect(panel.warnings).toHaveLength(1);
      expect(panel.warnings[0]).toContain("no location band");
      expect(panel.warnings[0]).toContain("1 'location' value(s)");
    },
  );

  it("formats with a location band do not warn", () => {
    const panel = parse({ rows: [[{ label: "A", location: "Cuisine" }]] });
    expect(panel.warnings).toEqual([]);
  });

  it("format override is validated before the rows", () => {
    const data = {
      format: "3cm",
      rows: [[{ label: "A", location: "Cuisine" }]],
    };
    expect(parse(data).warnings).toEqual([]);
    expect(parse(data, "1.8cm").warnings.length).toBeGreaterThan(0);
  });
});

describe("PDF rendering", () => {
  it("rendered geometry is exact (A4 landscape, 18 mm, 36 mm, 234 mm)", async () => {
    const dir = makeTempDir();
    const panel = parse({
      rows: [
        [
          { label: "A", location: "x", size: 2 },
          { label: "B", location: "y" },
        ],
      ],
      modules_per_row: 13,
    });
    const out = path.join(dir, "p.pdf");
    expect(await renderToFile(panel, out)).toBe(1);

    const doc = await PDFDocument.load(readFileSync(out));
    const { width, height } = doc.getPage(0).getSize();
    expect([Math.round(width / MM), Math.round(height / MM)]).toEqual([
      297, 210,
    ]);

    const widths = await rectWidthsMm(out);
    expect(widths.has(18)).toBe(true);
    expect(widths.has(36)).toBe(true);
    expect(widths.has(234)).toBe(true);
  });

  it("sizes labels per cell, not per row", async () => {
    const sizes = await renderLabels([
      { label: "Four" },
      { label: "Interrupteur différentiel" },
    ]);
    const shortSize = sizes[0]!;
    const longSize = sizes[sizes.length - 1]!;
    expect(shortSize).toBeGreaterThan(longSize);
  });

  it("a short label keeps its size whatever the neighbour", async () => {
    const alone = (await renderLabels([{ label: "Four" }]))[0];
    const withNeighbour = (
      await renderLabels([
        { label: "Four" },
        { label: "Interrupteur différentiel" },
      ])
    )[0];
    expect(alone).toBe(withNeighbour);
  });

  it("a double module sizes its label larger", async () => {
    const narrow = (await renderLabels([{ label: "Lave vaisselle" }]))[0]!;
    const wide = (
      await renderLabels([{ label: "Lave vaisselle", size: 2 }])
    )[0]!;
    expect(wide).toBeGreaterThan(narrow);
  });

  it("locations are also sized per cell", async () => {
    const shortSize = (
      await renderLabels([{ location: "WC", color: "bleu" }])
    )[0]!;
    const longSize = (
      await renderLabels([
        { location: "Salle de bain Couloir Palier étage", color: "bleu" },
      ])
    )[0]!;
    expect(shortSize).toBeGreaterThan(longSize);
  });

  it("font size stays within bounds (4 pt to 9 pt)", async () => {
    const sizes = await renderLabels([
      { label: "Four" },
      { label: "Antidisestablishmentarianismesque" },
    ]);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(9.0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(4.0);
  });

  it("narrow 1.8cm format paints the label band, not a location band", async () => {
    const dir = makeTempDir();
    const panel = parse({
      format: "1.8cm",
      rows: [[{ label: "Prises", color: "bleu" }]],
    });
    const out = path.join(dir, "p.pdf");
    await renderToFile(panel, out);

    const rects = await rectsMm(out);
    const heights = new Set(rects.map((r) => r[3]));
    expect(heights.has(8)).toBe(true);
    expect(heights.has(13)).toBe(false);
    expect(heights.has(22)).toBe(false);

    const outline = rects.find((r) => r[3] === 18)!;
    const band = rects.find((r) => r[3] === 8)!;
    expect(band[1]).toBeCloseTo(outline[1], 2);
  });

  it("narrow 1.8cm format leaves uncoloured modules unpainted", async () => {
    const dir = makeTempDir();
    const panel = parse({
      format: "1.8cm",
      rows: [[{ label: "Disjoncteur" }]],
    });
    const out = path.join(dir, "p.pdf");
    await renderToFile(panel, out);

    const heights = new Set((await rectsMm(out)).map((r) => r[3]));
    expect(heights.has(8)).toBe(false);
  });

  it("no cut marks removes the row outline", async () => {
    const dir = makeTempDir();
    const panel = parse({ rows: [[{ label: "A", location: "x" }]] });
    panel.cutMarks = false;
    const out = path.join(dir, "p.pdf");
    await renderToFile(panel, out);

    expect((await rectWidthsMm(out)).has(234)).toBe(false);
  });

  it("long rows paginate across multiple pages", async () => {
    const dir = makeTempDir();
    const panel = parse({
      rows: Array.from({ length: 12 }, () => [{ label: "A" }]),
      format: "5cm",
    });
    const out = path.join(dir, "p.pdf");
    const pages = await renderToFile(panel, out);
    const doc = await PDFDocument.load(readFileSync(out));
    expect(pages).toBe(doc.getPageCount());
    expect(pages).toBeGreaterThan(1);
  });
});

describe("bundled samples", () => {
  it.each([SAMPLE_YAML, SAMPLE_18_YAML])(
    "bundled sample %s is valid and renders",
    async (sample) => {
      const dir = makeTempDir();
      const out = path.join(dir, "sample.pdf");
      const { io } = captureIO();
      expect(await main([sample, "-o", out], io)).toBe(0);
      expect(statSync(out).isFile()).toBe(true);
    },
  );

  it.each([SAMPLE_YAML, SAMPLE_18_YAML])(
    "bundled sample %s exercises documented features",
    (sample) => {
      const panel = parse(parseYamlRaw(readFileSync(sample, "utf-8")));
      const modules = panel.rows.flat();
      expect(modules.some((m) => m.size === 2)).toBe(true);
      expect(modules.some((m) => m.color?.startsWith("#"))).toBe(true);
      expect(modules.some((m) => !m.icon && !m.label)).toBe(true);
      expect(modules.every((m) => Boolean(m.icon) || !m.label)).toBe(true);
    },
  );

  it("default sample shows multi-line locations", () => {
    const panel = parse(parseYamlRaw(readFileSync(SAMPLE_YAML, "utf-8")));
    expect(panel.rows.flat().some((m) => m.location.includes("\n"))).toBe(true);
  });

  it("narrow sample has no locations and needs no warning", () => {
    const panel = parse(parseYamlRaw(readFileSync(SAMPLE_18_YAML, "utf-8")));
    expect(panel.format).toBe("1.8cm");
    expect(panel.rows.flat().some((m) => Boolean(m.location))).toBe(false);
    expect(panel.warnings).toEqual([]);
    const modules = panel.rows.flat().filter((m) => Boolean(m.label));
    expect(modules.some((m) => Boolean(m.color))).toBe(true);
    expect(modules.some((m) => !m.color)).toBe(true);
  });
});

describe("CLI", () => {
  it("end-to-end generates PDF next to input", async () => {
    const dir = makeTempDir();
    const src = path.join(dir, "panel.yaml");
    writeFileSync(
      src,
      "rows:\n  - - label: Prise de courant\n      location: Cuisine\n      color: bleu\n",
      "utf-8",
    );
    const { io, out } = captureIO();
    expect(await main([src], io)).toBe(0);
    expect(statSync(path.join(dir, "panel.pdf")).isFile()).toBe(true);
    expect(out()).toContain("1 row(s)");
  });

  it("reports errors and writes nothing", async () => {
    const dir = makeTempDir();
    const src = path.join(dir, "bad.yaml");
    writeFileSync(src, "rows:\n  - - icon: nope\n", "utf-8");
    const { io, err } = captureIO();
    expect(await main([src], io)).toBe(2);
    expect(err()).toContain("unknown icon");
    expect(() => statSync(path.join(dir, "bad.pdf"))).toThrow();
  });

  it("returns 2 on missing file", async () => {
    const { io } = captureIO();
    expect(await main(["/nonexistent/panel.yaml"], io)).toBe(2);
  });

  it("returns 2 when input is missing", async () => {
    const { io } = captureIO();
    expect(await main([], io)).toBe(2);
  });

  it("supports -f format override", async () => {
    const dir = makeTempDir();
    const src = path.join(dir, "p.yaml");
    writeFileSync(src, "rows:\n  - - Prise de courant\n", "utf-8");
    const { io, out } = captureIO();
    expect(await main([src, "-f", "5cm"], io)).toBe(0);
    expect(out()).toContain("50 mm high");
  });

  it("reports dropped location warning on stderr and still renders", async () => {
    const dir = makeTempDir();
    const src = path.join(dir, "p.yaml");
    const outPath = path.join(dir, "p.pdf");
    writeFileSync(
      src,
      "rows:\n  - - label: Prise\n      location: Cuisine\n",
      "utf-8",
    );
    const { io, out, err } = captureIO();
    expect(await main([src, "-f", "1.8cm", "-o", outPath], io)).toBe(0);
    expect(err()).toContain("warning");
    expect(err()).toContain("no location band");
    expect(out()).toContain("18 mm high");
    expect(statSync(outPath).isFile()).toBe(true);
  });

  it("supports --list-icons", async () => {
    const { io, out } = captureIO();
    expect(await main(["--list-icons"], io)).toBe(0);
    expect(out()).toContain(`${AVAILABLE_ICONS.length} icons available`);
    expect(out()).toContain("interrupteur-differentiel");
    expect(out()).toContain("pompe-a-chaleur");
  });
});
