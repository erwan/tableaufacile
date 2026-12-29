/**
 * Shared physical geometry, label formats, and colour palette.
 * Zero external dependencies — safe to import anywhere without pulling in pdf-lib.
 */

/** One millimetre in PDF points (72 pt / 25.4 mm). */
export const MM = 72 / 25.4;

/** A4 landscape dimensions in PDF points (297 mm × 210 mm). */
export const A4_LANDSCAPE_W = 297 * MM;
export const A4_LANDSCAPE_H = 210 * MM;

/** One DIN module. Do not change: it must match the physical breaker pitch. */
export const MODULE_W = 18 * MM;

export const PAGE_MARGIN = 10 * MM;
export const ROW_GAP = 8 * MM;
export const ICON_PAD = 1.2 * MM;
export const TEXT_PAD = 1.0 * MM;
export const MAX_FONT = 9.0;
export const MIN_FONT = 4.0;
export const LEADING_RATIO = 1.15;

export const CUT_COLOR = "#bbbbbb";
export const TICK_LEN = 3 * MM;

export interface FormatSpec {
  readonly icon: number;
  readonly label: number;
  readonly location: number | null;
  /** Paint the module colour behind the label instead of the location band. */
  readonly coloredLabel: boolean;
  readonly height: number;
}

function makeFormat(
  icon: number,
  label: number,
  location: number | null,
  coloredLabel = false,
): FormatSpec {
  return {
    icon,
    label,
    location,
    coloredLabel,
    height: icon + label + (location ?? 0),
  };
}

export const FORMATS = {
  // 18 mm: no location band, the colour goes on the label. The icon band is
  // the same 10 mm as 3cm, so the pictogram comes out the same size.
  "1.8cm": makeFormat(10 * MM, 8 * MM, null, true),
  "3cm": makeFormat(10 * MM, 7 * MM, 13 * MM, false),
  "3cm-app": makeFormat(18 * MM, 12 * MM, null, false),
  "5cm": makeFormat(18 * MM, 10 * MM, 22 * MM, false),
} as const satisfies Record<string, FormatSpec>;

export type FormatName = keyof typeof FORMATS;

export const FORMAT_NAMES = Object.keys(FORMATS).sort() as FormatName[];

/**
 * Formats that silently drop a module's `location` because they have no band
 * for it. panel.ts warns when a description uses one of these with locations.
 */
export const FORMATS_WITHOUT_LOCATION: ReadonlySet<FormatName> = new Set(
  (Object.entries(FORMATS) as Array<[FormatName, FormatSpec]>)
    .filter(([, fmt]) => fmt.location === null)
    .map(([name]) => name),
);

export const DEFAULT_COLOR = "#666666";

export const COLORS: Readonly<Record<string, string>> = {
  gris: "#666666",
  bleu: "#186b9c",
  ocre: "#e49d21",
  violet: "#772581",
  rouge: "#cc0000",
  vert: "#2F8125",
  marron: "#9C4918",
  orange: "#ff7100",
  bleuvert: "#2dacb7",
};

export function stripHeight(fmt: FormatName): number {
  return FORMATS[fmt].height;
}
