/**
 * Canonical YAML serialization and Panel helpers for the web editor.
 *
 * Output is 100% compatible with the CLI (`etiquettes`) and round-trips
 * losslessly through `parseYaml()`.
 */

import { stringify } from "yaml";

import { resolveIcon } from "../../../src/icons.js";
import type { Module, Panel } from "../../../src/panel.js";

export function isEmptyModule(mod: Module): boolean {
  return !mod.icon && !mod.label && !mod.location && !mod.color && mod.size === 1;
}

/** Remove trailing blank padding modules while keeping internal blank gaps. */
export function trimTrailingBlanks(row: Module[]): Module[] {
  let end = row.length;
  while (end > 0) {
    const mod = row[end - 1];
    if (!mod || !isEmptyModule(mod)) break;
    end--;
  }
  return row.slice(0, end);
}

/** Deep-clone a Panel so undo/redo snapshots are immutable. */
export function clonePanel(panel: Panel): Panel {
  return {
    title: panel.title,
    format: panel.format,
    modulesPerRow: panel.modulesPerRow,
    cutMarks: panel.cutMarks,
    warnings: [...panel.warnings],
    rows: panel.rows.map((row) => row.map((mod) => ({ ...mod }))),
  };
}

export const YAML_EXPORT_HEADER =
  "# yaml-language-server: $schema=https://tableaufacile.caffeinelab.net/schema.json\n" +
  "# Documentation IA & catalogue d'icônes : https://tableaufacile.caffeinelab.net/llms.txt\n";

/**
 * Serialize a Panel into clean, readable YAML.
 */
export function serializePanelToYaml(
  panel: Panel,
  options?: { includeHeader?: boolean },
): string {
  const doc: Record<string, unknown> = {};

  if (panel.title.trim()) {
    doc.title = panel.title.trim();
  }
  doc.format = panel.format;
  doc.modules_per_row = panel.modulesPerRow;
  if (!panel.cutMarks) {
    doc.cut_marks = false;
  }

  doc.rows = panel.rows.map((row) => {
    const trimmed = panel.modulesPerRow !== null ? trimTrailingBlanks(row) : row;
    return trimmed.map((mod) => {
      if (isEmptyModule(mod)) {
        return {};
      }
      const entry: Record<string, unknown> = {};
      const inferred = mod.label ? resolveIcon(mod.label) : null;
      if (mod.icon && mod.icon !== inferred) {
        entry.icon = mod.icon;
      }
      if (mod.label) {
        entry.label = mod.label;
      }
      if (mod.location) {
        entry.location = mod.location;
      }
      if (mod.color) {
        entry.color = mod.color;
      }
      if (mod.size > 1) {
        entry.size = mod.size;
      }
      return entry;
    });
  });

  const yamlBody = stringify(doc, {
    indent: 2,
    lineWidth: 100,
    nullStr: "null",
  });

  return options?.includeHeader ? `${YAML_EXPORT_HEADER}${yamlBody}` : yamlBody;
}

/**
 * Pad or keep a row according to `modulesPerRow`, matching `parse()` behavior
 * when editing in the visual workbench.
 */
export function padRow(row: Module[], modulesPerRow: number | null): Module[] {
  const trimmed = trimTrailingBlanks(row);
  if (modulesPerRow === null) {
    return trimmed;
  }
  const used = trimmed.reduce((sum, m) => sum + m.size, 0);
  if (used >= modulesPerRow) {
    return trimmed;
  }
  const padded = [...trimmed];
  for (let i = 0; i < modulesPerRow - used; i++) {
    padded.push({
      icon: null,
      label: "",
      location: "",
      color: null,
      size: 1,
    });
  }
  return padded;
}
