/**
 * Node.js filesystem helpers for loading YAML panels and writing rendered PDFs
 * to disk.
 */

import { readFile, writeFile } from "node:fs/promises";

import { parseYaml, type Panel } from "./panel.js";
import { renderPdf } from "./render.js";

export async function loadPanel(
  filePath: string,
  formatOverride?: string | null,
): Promise<Panel> {
  const text = await readFile(filePath, "utf-8");
  return parseYaml(text, formatOverride);
}

export async function renderToFile(
  panel: Panel,
  outPath: string,
): Promise<number> {
  const { bytes, pages } = await renderPdf(panel);
  await writeFile(outPath, bytes);
  return pages;
}
