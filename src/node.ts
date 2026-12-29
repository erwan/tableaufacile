/**
 * Node.js filesystem helpers for loading YAML panels, reading bundled PNG icons,
 * and writing rendered PDFs to disk.
 */

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { IconName } from "./icons.js";
import { parseYaml, type Panel } from "./panel.js";
import { renderPdf, type IconLoader } from "./render.js";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
export const ICON_DIR = path.resolve(THIS_DIR, "..", "assets", "icons");

export function createFsIconLoader(iconDir: string = ICON_DIR): IconLoader {
  return async (stem: IconName): Promise<Uint8Array> => {
    const filePath = path.join(iconDir, `${stem}.png`);
    const buf = await readFile(filePath);
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  };
}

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
  iconDir: string = ICON_DIR,
): Promise<number> {
  const { bytes, pages } = await renderPdf(panel, createFsIconLoader(iconDir));
  await writeFile(outPath, bytes);
  return pages;
}
