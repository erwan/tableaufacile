/**
 * PDF rendering of electric panel labels using pdf-lib.
 *
 * Geometry follows the standard DIN rail pitch: one module is 18 mm wide.
 * Band heights are taken from qlefevre/etiquettes-tableau-electrique's print CSS.
 *
 * Pure and browser-safe: icon bytes are supplied via an IconLoader callback.
 */

import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFImage,
  type PDFPage,
  type RGB,
} from "pdf-lib";

import {
  A4_LANDSCAPE_H,
  A4_LANDSCAPE_W,
  COLORS,
  CUT_COLOR,
  DEFAULT_COLOR,
  FORMATS,
  ICON_PAD,
  LEADING_RATIO,
  MAX_FONT,
  MIN_FONT,
  MODULE_W,
  PAGE_MARGIN,
  ROW_GAP,
  TEXT_PAD,
  TICK_LEN,
  stripHeight,
  type FormatName,
} from "./constants.js";
import type { IconName } from "./icons.js";
import type { Module, Panel } from "./panel.js";

export {
  A4_LANDSCAPE_H,
  A4_LANDSCAPE_W,
  COLORS,
  CUT_COLOR,
  DEFAULT_COLOR,
  FORMATS,
  FORMATS_WITHOUT_LOCATION,
  FORMAT_NAMES,
  ICON_PAD,
  LEADING_RATIO,
  MAX_FONT,
  MIN_FONT,
  MM,
  MODULE_W,
  PAGE_MARGIN,
  ROW_GAP,
  TEXT_PAD,
  TICK_LEN,
  stripHeight,
  type FormatName,
  type FormatSpec,
} from "./constants.js";

const BLACK = rgb(0, 0, 0);
const WHITE = rgb(1, 1, 1);

export type IconLoader = (
  stem: IconName,
) => Promise<Uint8Array> | Uint8Array;

export interface RenderResult {
  bytes: Uint8Array;
  pages: number;
}

export function parseHexColor(hex: string): RGB {
  const clean = hex.startsWith("#") ? hex.slice(1) : hex;
  const r = Number.parseInt(clean.slice(0, 2), 16) / 255;
  const g = Number.parseInt(clean.slice(2, 4), 16) / 255;
  const b = Number.parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

export function resolveColor(value: string | null | undefined): RGB {
  const key = value || DEFAULT_COLOR;
  const hex = COLORS[key] ?? key;
  return parseHexColor(hex);
}

function breakWord(
  word: string,
  font: PDFFont,
  size: number,
  maxW: number,
): string[] {
  const pieces: string[] = [];
  let cur = "";
  for (const ch of word) {
    if (cur && font.widthOfTextAtSize(cur + ch, size) > maxW) {
      pieces.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  if (cur) {
    pieces.push(cur);
  }
  return pieces.length > 0 ? pieces : [word];
}

function wrapText(
  text: string,
  font: PDFFont,
  size: number,
  maxW: number,
): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    const trimmed = para.trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let cur = "";
    for (const word of words) {
      if (font.widthOfTextAtSize(word, size) > maxW) {
        if (cur) {
          lines.push(cur);
          cur = "";
        }
        const pieces = breakWord(word, font, size, maxW);
        lines.push(...pieces.slice(0, -1));
        cur = pieces[pieces.length - 1] ?? "";
        continue;
      }
      const trial = cur ? `${cur} ${word}` : word;
      if (font.widthOfTextAtSize(trial, size) <= maxW) {
        cur = trial;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    lines.push(cur);
  }
  return lines;
}

function fitSize(
  text: string,
  font: PDFFont,
  maxW: number,
  maxH: number,
): number {
  let size = MAX_FONT;
  while (size > MIN_FONT) {
    const lines = wrapText(text, font, size, maxW);
    if (lines.length * size * LEADING_RATIO <= maxH) {
      return size;
    }
    size -= 0.25;
  }
  return MIN_FONT;
}

function drawTextBlock(
  page: PDFPage,
  text: string,
  font: PDFFont,
  color: RGB,
  cx: number,
  bandTop: number,
  bandH: number,
  maxW: number,
): void {
  if (!text) return;
  const availH = bandH - 2 * TEXT_PAD;
  const size = fitSize(text, font, maxW, availH);
  const leading = size * LEADING_RATIO;
  const allLines = wrapText(text, font, size, maxW);
  const keep = Math.max(1, Math.floor(availH / leading));
  const lines = allLines.slice(0, keep);
  const blockH = lines.length * leading;
  let baseline = bandTop - (bandH - blockH) / 2 - size * 0.85;

  for (const line of lines) {
    if (line) {
      const lineW = font.widthOfTextAtSize(line, size);
      page.drawText(line, {
        x: cx - lineW / 2,
        y: baseline,
        size,
        font,
        color,
      });
    }
    baseline -= leading;
  }
}

interface RenderFonts {
  label: PDFFont;
  location: PDFFont;
}

function drawModule(
  page: PDFPage,
  module: Module,
  iconImage: PDFImage | undefined,
  fonts: RenderFonts,
  x: number,
  top: number,
  width: number,
  fmt: FormatName,
): void {
  const f = FORMATS[fmt];
  const cx = x + width / 2;

  // --- icon band -------------------------------------------------------
  page.drawLine({
    start: { x, y: top },
    end: { x: x + width, y: top },
    thickness: 0.5,
    color: BLACK,
  });

  if (iconImage) {
    const side = Math.min(f.icon - 2 * ICON_PAD, width - 2 * ICON_PAD);
    if (side > 0) {
      page.drawImage(iconImage, {
        x: cx - side / 2,
        y: top - f.icon + (f.icon - side) / 2,
        width: side,
        height: side,
      });
    }
  }

  // --- label band ------------------------------------------------------
  const labelTop = top - f.icon;
  const filled = f.coloredLabel && Boolean(module.color);
  if (filled) {
    page.drawRectangle({
      x,
      y: labelTop - f.label,
      width,
      height: f.label,
      color: resolveColor(module.color),
    });
  }
  drawTextBlock(
    page,
    module.label,
    filled ? fonts.location : fonts.label,
    filled ? WHITE : BLACK,
    cx,
    labelTop,
    f.label,
    width - 2 * TEXT_PAD,
  );

  // --- location band ---------------------------------------------------
  if (f.location === null) {
    // No location row: close the strip with a rule.
    page.drawLine({
      start: { x, y: labelTop - f.label },
      end: { x: x + width, y: labelTop - f.label },
      thickness: 0.5,
      color: BLACK,
    });
    return;
  }

  const locTop = labelTop - f.label;
  // Only paint a band when there is something to show, so unused modules
  // stay visibly blank instead of turning into grey bars.
  if (module.location || module.color) {
    page.drawRectangle({
      x,
      y: locTop - f.location,
      width,
      height: f.location,
      color: resolveColor(module.color),
    });
    drawTextBlock(
      page,
      module.location,
      fonts.location,
      WHITE,
      cx,
      locTop,
      f.location,
      width - 2 * TEXT_PAD,
    );
  }
}

function drawCutMarks(
  page: PDFPage,
  x: number,
  top: number,
  width: number,
  height: number,
): void {
  const bottom = top - height;
  const right = x + width;
  const cutColor = parseHexColor(CUT_COLOR);

  page.drawRectangle({
    x,
    y: bottom,
    width,
    height,
    borderColor: cutColor,
    borderWidth: 0.25,
  });

  const corners: Array<[number, number]> = [
    [x, top],
    [right, top],
    [x, bottom],
    [right, bottom],
  ];
  for (const [cx, cy] of corners) {
    page.drawLine({
      start: { x: cx - TICK_LEN, y: cy },
      end: { x: cx + TICK_LEN, y: cy },
      thickness: 0.25,
      color: cutColor,
    });
    page.drawLine({
      start: { x: cx, y: cy - TICK_LEN },
      end: { x: cx, y: cy + TICK_LEN },
      thickness: 0.25,
      color: cutColor,
    });
  }
}

function drawRow(
  page: PDFPage,
  modules: Module[],
  iconImages: Map<IconName, PDFImage>,
  fonts: RenderFonts,
  x0: number,
  top: number,
  fmt: FormatName,
  cutMarks: boolean,
): void {
  const f = FORMATS[fmt];
  const height = f.height;
  const rowW = modules.reduce((sum, m) => sum + m.size, 0) * MODULE_W;

  if (cutMarks) {
    drawCutMarks(page, x0, top, rowW, height);
  }

  let x = x0;
  for (const module of modules) {
    const width = MODULE_W * module.size;
    const iconImage = module.icon ? iconImages.get(module.icon) : undefined;
    drawModule(page, module, iconImage, fonts, x, top, width, fmt);
    x += width;
  }

  // Hairline separators between coloured cells, as on the website. Whichever
  // band carries the colour is the bottom one, so both cases share this code.
  const sepH = f.location ?? (f.coloredLabel ? f.label : 0);
  if (sepH > 0) {
    const bandBottom = top - height;
    let sepX = x0;
    for (let i = 0; i < modules.length - 1; i++) {
      const mod = modules[i];
      if (!mod) continue;
      sepX += MODULE_W * mod.size;
      page.drawLine({
        start: { x: sepX, y: bandBottom },
        end: { x: sepX, y: bandBottom + sepH },
        thickness: 0.5,
        color: WHITE,
      });
    }
  }
}

/**
 * Render a Panel to PDF bytes. Works identically in Node.js and the browser.
 */
export async function renderPdf(
  panel: Panel,
  loadIcon: IconLoader,
): Promise<RenderResult> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(panel.title || "Étiquettes tableau électrique");
  pdfDoc.setAuthor("etiquettes");

  const fonts: RenderFonts = {
    label: await pdfDoc.embedFont(StandardFonts.Helvetica),
    location: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
  };

  // Embed each distinct icon PNG once.
  const stems = new Set<IconName>();
  for (const row of panel.rows) {
    for (const mod of row) {
      if (mod.icon) stems.add(mod.icon);
    }
  }
  const iconImages = new Map<IconName, PDFImage>();
  for (const stem of stems) {
    const bytes = await loadIcon(stem);
    iconImages.set(stem, await pdfDoc.embedPng(bytes));
  }

  const height = stripHeight(panel.format);
  let page = pdfDoc.addPage([A4_LANDSCAPE_W, A4_LANDSCAPE_H]);
  let pages = 1;
  let y = A4_LANDSCAPE_H - PAGE_MARGIN;

  for (const row of panel.rows) {
    if (y - height < PAGE_MARGIN) {
      page = pdfDoc.addPage([A4_LANDSCAPE_W, A4_LANDSCAPE_H]);
      pages += 1;
      y = A4_LANDSCAPE_H - PAGE_MARGIN;
    }
    const rowW = row.reduce((sum, m) => sum + m.size, 0) * MODULE_W;
    const x0 = (A4_LANDSCAPE_W - rowW) / 2;
    drawRow(
      page,
      row,
      iconImages,
      fonts,
      x0,
      y,
      panel.format,
      panel.cutMarks,
    );
    y -= height + ROW_GAP;
  }

  const bytes = await pdfDoc.save();
  return { bytes, pages };
}
