/**
 * Browser icon loader (cached fetch) and lazy-loaded pdf-lib renderer.
 */

import type { IconName } from "../../../src/icons.js";
import type { Panel } from "../../../src/panel.js";
import type { IconLoader, RenderResult } from "../../../src/render.js";

const iconCache = new Map<IconName, Uint8Array>();

export function iconUrl(stem: IconName): string {
  const base = import.meta.env.BASE_URL ?? "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}icons/${stem}.png`;
}

export function createBrowserIconLoader(): IconLoader {
  return async (stem: IconName): Promise<Uint8Array> => {
    const cached = iconCache.get(stem);
    if (cached) return cached;

    const response = await fetch(iconUrl(stem));
    if (!response.ok) {
      throw new Error(`Impossible de charger l'icône '${stem}' (${response.status})`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    iconCache.set(stem, bytes);
    return bytes;
  };
}

/**
 * Lazy-load `src/render.ts` (and therefore `pdf-lib`) only when generating a PDF.
 */
export async function generatePanelPdf(panel: Panel): Promise<RenderResult> {
  const { renderPdf } = await import("../../../src/render.js");
  return renderPdf(panel, createBrowserIconLoader());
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
