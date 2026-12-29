/**
 * Icon catalogue, French appliance aliases, accent-insensitive normalisation,
 * and fuzzy matching for typo suggestions.
 */

export const AVAILABLE_ICONS = [
  "chargeur-voiture",
  "chaudiere",
  "chauffe-eau",
  "climatiseur",
  "congelateur",
  "contacteur-hphc",
  "contacteur-jour-nuit",
  "contacteur-jour-nuit2",
  "disjoncteur",
  "eclairage",
  "empty",
  "four",
  "hotte",
  "interphone",
  "interrupteur-differentiel",
  "lave-linge",
  "lave-vaisselle",
  "micro-ondes",
  "none",
  "parafoudre",
  "plaque-cuisson",
  "prise",
  "prise-terre",
  "radiateur",
  "refrigerateur",
  "refrigerateur2",
  "seche-linge",
  "smart-home",
  "sonnerie",
  "vmc",
  "volets",
] as const;

export type IconName = (typeof AVAILABLE_ICONS)[number];

const AVAILABLE_ICON_SET: ReadonlySet<string> = new Set(AVAILABLE_ICONS);

/**
 * Human-readable French names whose normalised form differs from the file stem.
 * Anything that already normalises to a stem (Éclairage -> eclairage, Chaudière
 * -> chaudiere, ...) needs no entry here.
 */
export const ALIASES: Readonly<Record<string, IconName>> = {
  "prise-de-courant": "prise",
  "prise-de-terre": "prise-terre",
  "prise-20a": "prise",
  "plaque-de-cuisson": "plaque-cuisson",
  "chargeur-de-voiture": "chargeur-voiture",
  "chargeur-vehicule-electrique": "chargeur-voiture",
  "contacteur-hp-hc": "contacteur-hphc",
  "contacteur-heures-creuses": "contacteur-hphc",
  telerupteur: "eclairage",
  lumiere: "eclairage",
  "eau-chaude": "chauffe-eau",
  "ballon-d-eau-chaude": "chauffe-eau",
  chauffage: "radiateur",
  convecteur: "radiateur",
  "seche-serviette": "radiateur",
  clim: "climatiseur",
  frigo: "refrigerateur",
  congelo: "congelateur",
  "volet-roulant": "volets",
  "volets-roulants": "volets",
  domotique: "smart-home",
  sonnette: "sonnerie",
  carillon: "sonnerie",
  differentiel: "interrupteur-differentiel",
  "inter-differentiel": "interrupteur-differentiel",
  id: "interrupteur-differentiel",
  vide: "none",
  libre: "none",
  aucun: "none",
};

/**
 * Normalise a name for icon lookup:
 * 'Interrupteur différentiel' -> 'interrupteur-differentiel'
 */
export function normalize(value: string): string {
  const stripped = value.normalize("NFD").replace(/\p{Mn}/gu, "");
  return stripped
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Map an icon name or a French appliance name to an icon stem. */
export function resolveIcon(value: string): IconName | null {
  const normalized = normalize(value);
  const key = ALIASES[normalized] ?? normalized;
  return AVAILABLE_ICON_SET.has(key) ? (key as IconName) : null;
}

/**
 * Ratcliff/Obershelp similarity ratio (matching Python's difflib.SequenceMatcher),
 * used to suggest close icon names on typos.
 */
function sequenceRatio(a: string, b: string): number {
  const total = a.length + b.length;
  if (total === 0) return 1;

  function matchingChars(
    aStart: number,
    aEnd: number,
    bStart: number,
    bEnd: number,
  ): number {
    let bestLen = 0;
    let bestA = aStart;
    let bestB = bStart;

    for (let i = aStart; i < aEnd; i++) {
      for (let j = bStart; j < bEnd; j++) {
        let len = 0;
        while (
          i + len < aEnd &&
          j + len < bEnd &&
          a[i + len] === b[j + len]
        ) {
          len++;
        }
        if (len > bestLen) {
          bestLen = len;
          bestA = i;
          bestB = j;
        }
      }
    }

    if (bestLen === 0) return 0;

    let count = bestLen;
    if (bestA > aStart && bestB > bStart) {
      count += matchingChars(aStart, bestA, bStart, bestB);
    }
    if (bestA + bestLen < aEnd && bestB + bestLen < bEnd) {
      count += matchingChars(bestA + bestLen, aEnd, bestB + bestLen, bEnd);
    }
    return count;
  }

  return (2 * matchingChars(0, a.length, 0, b.length)) / total;
}

/** Return up to `maxResults` icon/alias names close to `word`. */
export function closeIconMatches(
  word: string,
  maxResults = 3,
  cutoff = 0.6,
): string[] {
  const target = normalize(word);
  const candidates = [...AVAILABLE_ICONS, ...Object.keys(ALIASES)];
  const scored: Array<{ name: string; score: number }> = [];

  for (const name of candidates) {
    const score = sequenceRatio(target, name);
    if (score >= cutoff) {
      scored.push({ name, score });
    }
  }

  scored.sort((x, y) => y.score - x.score);
  return scored.slice(0, maxResults).map((entry) => entry.name);
}
