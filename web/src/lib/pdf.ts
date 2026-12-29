/**
 * Lazy-loaded pdf-lib renderer and browser download helpers.
 */

import type { Panel } from "../../../src/panel.js";
import type { RenderResult } from "../../../src/render.js";

/**
 * Lazy-load `src/render.ts` (and therefore `pdf-lib`) only when generating a PDF.
 */
export async function generatePanelPdf(panel: Panel): Promise<RenderResult> {
  const { renderPdf } = await import("../../../src/render.js");
  return renderPdf(panel);
}

export function slugifyFilename(name: string): string {
  const clean = name
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return clean || "tableau";
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
