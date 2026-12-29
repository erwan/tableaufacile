/**
 * Panel description: YAML parsing, validation, and data types.
 *
 * Pure and browser-safe (no filesystem imports).
 */

import { parse as parseYamlRaw, YAMLParseError } from "yaml";

import { closeIconMatches, resolveIcon, type IconName } from "./icons.js";
import {
  A4_LANDSCAPE_W,
  COLORS,
  FORMATS,
  FORMATS_WITHOUT_LOCATION,
  MODULE_W,
  PAGE_MARGIN,
  type FormatName,
} from "./constants.js";

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export const MAX_ROW_WIDTH = A4_LANDSCAPE_W - 2 * PAGE_MARGIN;
export const MAX_MODULES_PER_ROW = Math.floor(MAX_ROW_WIDTH / MODULE_W);

const VALID_MODULE_KEYS = new Set(["icon", "label", "location", "color", "size"]);
const VALID_PANEL_KEYS = new Set([
  "title",
  "format",
  "modules_per_row",
  "cut_marks",
  "rows",
]);

/** One or more problems found in the YAML description. */
export class PanelError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(problems.join("\n"));
    this.name = "PanelError";
    this.problems = problems;
  }
}

export interface Module {
  icon: IconName | null;
  label: string;
  location: string;
  color: string | null;
  size: number;
}

export interface Panel {
  rows: Module[][];
  format: FormatName;
  modulesPerRow: number | null;
  cutMarks: boolean;
  title: string;
  /** Non-fatal notes about the description, surfaced by the CLI on stderr. */
  warnings: string[];
}

function emptyModule(): Module {
  return {
    icon: null,
    label: "",
    location: "",
    color: null,
    size: 1,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function typeLabel(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "list";
  return typeof value;
}

function parseModule(
  rawInput: unknown,
  where: string,
  problems: string[],
): Module {
  if (rawInput === null || rawInput === undefined) {
    return emptyModule();
  }
  const raw: unknown =
    typeof rawInput === "string" ? { label: rawInput } : rawInput;

  if (!isPlainObject(raw)) {
    problems.push(
      `${where}: expected a mapping or a string, got ${typeLabel(raw)}`,
    );
    return emptyModule();
  }

  const unknown = Object.keys(raw)
    .filter((k) => !VALID_MODULE_KEYS.has(k))
    .sort();
  if (unknown.length > 0) {
    problems.push(
      `${where}: unknown key(s) ${JSON.stringify(unknown)}; ` +
        `valid keys are ${JSON.stringify([...VALID_MODULE_KEYS].sort())}`,
    );
  }

  const label = raw.label != null ? String(raw.label) : "";
  const location = raw.location != null ? String(raw.location) : "";

  let size = 1;
  if (raw.size !== undefined) {
    if (
      typeof raw.size !== "number" ||
      !Number.isInteger(raw.size) ||
      raw.size < 1
    ) {
      problems.push(
        `${where}: 'size' must be an integer >= 1, got ${JSON.stringify(raw.size)}`,
      );
    } else {
      size = raw.size;
    }
  }

  let color: string | null = null;
  if (raw.color !== null && raw.color !== undefined) {
    const colorStr = String(raw.color);
    if (!(colorStr in COLORS) && !HEX_RE.test(colorStr)) {
      problems.push(
        `${where}: unknown color '${colorStr}'; use one of ` +
          `${JSON.stringify(Object.keys(COLORS).sort())} or a '#rrggbb' value`,
      );
    } else {
      color = colorStr;
    }
  }

  let icon: IconName | null = null;
  if (raw.icon !== null && raw.icon !== undefined) {
    const requested = String(raw.icon);
    icon = resolveIcon(requested);
    if (icon === null) {
      const close = closeIconMatches(requested, 3);
      const hint = close.length > 0 ? ` Did you mean: ${close.join(", ")}?` : "";
      problems.push(
        `${where}: unknown icon '${requested}'.${hint} ` +
          "Run 'etiquettes --list-icons' to see them all.",
      );
    }
  } else if (label) {
    // No explicit icon: infer one from the label when it matches a known
    // appliance. Staying icon-less is fine, so this never errors.
    icon = resolveIcon(label);
  }

  return { icon, label, location, color, size };
}

function parseRows(
  rawRows: unknown[],
  panel: Panel,
  problems: string[],
): Module[][] {
  const rows: Module[][] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const r = i + 1;
    let rawRow: unknown = rawRows[i];

    // Accept both `- [mod, mod]` and `- {modules: [mod, mod]}`.
    if (isPlainObject(rawRow) && "modules" in rawRow) {
      rawRow = rawRow.modules;
    }
    if (rawRow === null || rawRow === undefined) {
      rawRow = [];
    }
    if (!Array.isArray(rawRow)) {
      problems.push(`row ${r}: expected a list of modules`);
      continue;
    }

    const modules = rawRow.map((raw, idx) =>
      parseModule(raw, `row ${r}, module ${idx + 1}`, problems),
    );
    let used = modules.reduce((sum, m) => sum + m.size, 0);

    const limit = panel.modulesPerRow;
    if (limit !== null) {
      if (used > limit) {
        problems.push(
          `row ${r}: uses ${used} module slots but 'modules_per_row' is ${limit}`,
        );
      } else {
        for (let pad = 0; pad < limit - used; pad++) {
          modules.push(emptyModule());
        }
        used = limit;
      }
    }

    if (used > MAX_MODULES_PER_ROW) {
      const widthMm = Math.round((used * MODULE_W) / (72 / 25.4));
      problems.push(
        `row ${r}: ${used} modules is ${widthMm} mm wide, ` +
          `which does not fit an A4 landscape page (max ${MAX_MODULES_PER_ROW})`,
      );
    }
    rows.push(modules);
  }

  // Not an error: `-f 1.8cm` on an existing panel should still work, but the
  // dropped text must not disappear without a word.
  if (FORMATS_WITHOUT_LOCATION.has(panel.format)) {
    let dropped = 0;
    for (const row of rows) {
      for (const mod of row) {
        if (mod.location) dropped++;
      }
    }
    if (dropped > 0) {
      panel.warnings.push(
        `format '${panel.format}' has no location band: ` +
          `${dropped} 'location' value(s) will not be printed`,
      );
    }
  }

  return rows;
}

/**
 * Build a Panel from a parsed YAML value.
 *
 * `formatOverride` (the CLI's -f flag) is applied *before* the rows are
 * checked, so validation and warnings describe the format actually rendered.
 */
export function parse(
  data: unknown,
  formatOverride?: string | null,
): Panel {
  const problems: string[] = [];

  if (data === null || data === undefined) {
    throw new PanelError(["the YAML file is empty"]);
  }
  if (!isPlainObject(data)) {
    throw new PanelError([
      `top level must be a mapping, got ${typeLabel(data)}`,
    ]);
  }

  const unknown = Object.keys(data)
    .filter((k) => !VALID_PANEL_KEYS.has(k))
    .sort();
  if (unknown.length > 0) {
    problems.push(
      `unknown top-level key(s) ${JSON.stringify(unknown)}; ` +
        `valid keys are ${JSON.stringify([...VALID_PANEL_KEYS].sort())}`,
    );
  }

  const panel: Panel = {
    rows: [],
    format: "3cm",
    modulesPerRow: 13,
    cutMarks: data.cut_marks !== undefined ? Boolean(data.cut_marks) : true,
    title: data.title != null ? String(data.title) : "",
    warnings: [],
  };

  const fmt = String(formatOverride || data.format || "3cm");
  if (!(fmt in FORMATS)) {
    problems.push(
      `unknown format '${fmt}'; valid formats are ${JSON.stringify(Object.keys(FORMATS).sort())}`,
    );
  } else {
    panel.format = fmt as FormatName;
  }

  const mpr = data.modules_per_row !== undefined ? data.modules_per_row : 13;
  if (mpr === null || mpr === false) {
    panel.modulesPerRow = null;
  } else if (
    typeof mpr !== "number" ||
    !Number.isInteger(mpr) ||
    mpr < 1
  ) {
    problems.push(
      `'modules_per_row' must be a positive integer or null, got ${JSON.stringify(mpr)}`,
    );
  } else if (mpr > MAX_MODULES_PER_ROW) {
    problems.push(
      `'modules_per_row' is ${mpr} but at most ${MAX_MODULES_PER_ROW} ` +
        "modules fit across an A4 landscape page",
    );
  } else {
    panel.modulesPerRow = mpr;
  }

  const rawRows = data.rows;
  if (!rawRows || (Array.isArray(rawRows) && rawRows.length === 0)) {
    problems.push("'rows' is missing or empty: nothing to draw");
  } else if (!Array.isArray(rawRows)) {
    problems.push(`'rows' must be a list, got ${typeLabel(rawRows)}`);
  } else {
    panel.rows = parseRows(rawRows, panel, problems);
  }

  if (problems.length > 0) {
    throw new PanelError(problems);
  }
  return panel;
}

/** Parse a YAML string into a validated Panel. */
export function parseYaml(
  text: string,
  formatOverride?: string | null,
): Panel {
  let data: unknown;
  try {
    data = parseYamlRaw(text);
  } catch (err) {
    const msg = err instanceof YAMLParseError ? err.message : String(err);
    throw new PanelError([`invalid YAML: ${msg}`]);
  }
  return parse(data, formatOverride);
}
