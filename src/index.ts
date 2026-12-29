/**
 * Public browser-safe library exports for etiquettes.
 */

export {
  ALIASES,
  AVAILABLE_ICONS,
  ICON_CATALOG,
  ICON_CATEGORIES,
  ICON_META,
  ICON_PATHS,
  closeIconMatches,
  getIconPath,
  normalize,
  resolveIcon,
  type IconCategoryId,
  type IconEntry,
  type IconName,
} from "./icons.js";

export {
  MAX_MODULES_PER_ROW,
  MAX_ROW_WIDTH,
  PanelError,
  parse,
  parseYaml,
  type Module,
  type Panel,
} from "./panel.js";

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
  parseHexColor,
  renderPdf,
  resolveColor,
  stripHeight,
  type FormatName,
  type FormatSpec,
  type RenderResult,
} from "./render.js";
