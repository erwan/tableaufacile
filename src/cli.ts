#!/usr/bin/env node
/** Command line interface. */

import { realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import {
  ALIASES,
  AVAILABLE_ICONS,
  ICON_CATALOG,
  ICON_CATEGORIES,
} from "./icons.js";
import { loadPanel, renderToFile } from "./node.js";
import { PanelError } from "./panel.js";
import { COLORS, FORMATS, FORMAT_NAMES, MM, stripHeight } from "./render.js";

export interface CliIO {
  stdout: (line: string) => void;
  stderr: (line: string) => void;
}

const DEFAULT_IO: CliIO = {
  stdout: (line) => process.stdout.write(`${line}\n`),
  stderr: (line) => process.stderr.write(`${line}\n`),
};

function usageLine(): string {
  return (
    "usage: etiquettes [-h] [-o OUTPUT] [-f {" +
    FORMAT_NAMES.join(",") +
    "}] [--no-cut-marks] [--list-icons] [input]"
  );
}

function helpText(): string {
  return [
    usageLine(),
    "",
    "Generate a printable PDF of labels for a French electric panel.",
    "",
    "positional arguments:",
    "  input                 YAML panel description",
    "",
    "options:",
    "  -h, --help            show this help message and exit",
    "  -o, --output OUTPUT   output PDF (default: <input>.pdf)",
    `  -f, --format FORMAT   override the label height (${FORMAT_NAMES.join(", ")})`,
    "  --no-cut-marks        omit the cutting guides around each strip",
    "  --list-icons          list available icons and exit",
    "",
    "Print the PDF at 100% scale ('Actual size'), never 'fit to page'.",
  ].join("\n");
}

function printIcons(io: CliIO): void {
  const reverse = new Map<string, string[]>();
  for (const [alias, stem] of Object.entries(ALIASES)) {
    const list = reverse.get(stem) ?? [];
    list.push(alias);
    reverse.set(stem, list);
  }

  io.stdout(`${AVAILABLE_ICONS.length} icons available:`);
  for (const cat of ICON_CATEGORIES) {
    io.stdout(`\n${cat.label}:`);
    for (const entry of ICON_CATALOG) {
      if (entry.category !== cat.id) continue;
      const aliases = reverse.get(entry.id);
      if (aliases && aliases.length > 0) {
        const extra = [...aliases].sort().join(", ");
        io.stdout(`  ${entry.id.padEnd(28)} ${extra}`);
      } else {
        io.stdout(`  ${entry.id}`);
      }
    }
  }
  io.stdout(
    "\nAny name is matched case- and accent-insensitively, so " +
      "'Interrupteur différentiel'\nresolves to 'interrupteur-differentiel'.",
  );
  io.stdout(
    `\nColors: ${Object.keys(COLORS).sort().join(", ")}, or any #rrggbb value.`,
  );
}

function isFile(filePath: string): boolean {
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function withPdfSuffix(filePath: string): string {
  const parsed = path.parse(filePath);
  return path.join(parsed.dir, `${parsed.name}.pdf`);
}

export async function main(
  argv: string[] = process.argv.slice(2),
  io: CliIO = DEFAULT_IO,
): Promise<number> {
  let values: {
    output?: string;
    format?: string;
    "no-cut-marks"?: boolean;
    "list-icons"?: boolean;
    help?: boolean;
  };
  let positionals: string[];

  try {
    const parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        output: { type: "string", short: "o" },
        format: { type: "string", short: "f" },
        "no-cut-marks": { type: "boolean", default: false },
        "list-icons": { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
    values = parsed.values;
    positionals = parsed.positionals;
  } catch (err) {
    io.stderr(usageLine());
    io.stderr(
      `etiquettes: error: ${err instanceof Error ? err.message : String(err)}`,
    );
    return 2;
  }

  if (values.help) {
    io.stdout(helpText());
    return 0;
  }

  if (values["list-icons"]) {
    printIcons(io);
    return 0;
  }

  if (values.format !== undefined && !(values.format in FORMATS)) {
    io.stderr(usageLine());
    io.stderr(
      `etiquettes: error: argument -f/--format: invalid choice: '${values.format}' ` +
        `(choose from ${FORMAT_NAMES.map((f) => `'${f}'`).join(", ")})`,
    );
    return 2;
  }

  const input = positionals[0];
  if (!input) {
    io.stderr(usageLine());
    io.stderr(
      "etiquettes: error: an input YAML file is required " +
        "(copy sample.yaml to get started, or try --list-icons)",
    );
    return 2;
  }

  if (!isFile(input)) {
    io.stderr(`etiquettes: error: no such file: ${input}`);
    return 2;
  }

  let panel;
  try {
    panel = await loadPanel(input, values.format);
  } catch (err) {
    if (err instanceof PanelError) {
      io.stderr(`etiquettes: ${err.problems.length} problem(s) in ${input}:`);
      for (const problem of err.problems) {
        io.stderr(`  - ${problem}`);
      }
      return 2;
    }
    throw err;
  }

  for (const warning of panel.warnings) {
    io.stderr(`etiquettes: warning: ${warning}`);
  }

  if (values["no-cut-marks"]) {
    panel.cutMarks = false;
  }

  const out = values.output ?? withPdfSuffix(input);
  const pages = await renderToFile(panel, out);

  const modules = panel.rows.reduce((sum, row) => sum + row.length, 0);
  const heightMm = Math.round(stripHeight(panel.format) / MM);
  io.stdout(
    `${out}: ${panel.rows.length} row(s), ${modules} modules, ` +
      `${panel.format} labels (${heightMm} mm high), ${pages} page(s).`,
  );
  io.stdout("Print at 100% scale — a module must measure exactly 18 mm.");
  return 0;
}

function isDirectExecution(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(entry);
  } catch {
    return false;
  }
}

if (isDirectExecution()) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (err) => {
      process.stderr.write(`etiquettes: fatal: ${String(err)}\n`);
      process.exitCode = 1;
    },
  );
}
