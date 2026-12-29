#!/usr/bin/env node
/**
 * Generate static AI-friendly documentation files into web/public/:
 *   - web/public/llms.txt     (LLM-optimized specification + full icon catalog + clickable URL format)
 *   - web/public/schema.json  (JSON Schema Draft 2020-12 for YAML/JSON validation & IDE autocomplete)
 *
 * Uses compiled dist/constants.js and dist/icons.js so docs never drift from code.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { COLORS, FORMAT_NAMES, FORMATS } from "../dist/constants.js";
import { ICON_CATALOG, ICON_CATEGORIES } from "../dist/icons.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "web", "public");
const SITE_URL = "https://tableaufacile.caffeinelab.net";

function buildLlmsTxt() {
  const colorList = Object.entries(COLORS)
    .map(([name, hex]) => `- \`${name}\` (${hex})`)
    .join("\n");

  const iconsByCategory = ICON_CATEGORIES.map((cat) => {
    const ids = ICON_CATALOG.filter((entry) => entry.category === cat.id).map(
      (entry) => entry.id,
    );
    return `- **${cat.label}**: ${ids.join(", ")}`;
  }).join("\n");

  return `# TableauFacile (etiquettes) — AI & LLM Specification

> Generate printable DIN-pitch (18 mm/module) PDF labels for French electrical panels (*tableaux électriques*).
> Web editor: ${SITE_URL}/editeur
> JSON Schema: ${SITE_URL}/schema.json

## How to help a user
When a user shares a photo of their electrical panel, describes their breakers in plain text, or asks to edit an existing panel:
1. Prefer outputting **both**:
   - A clickable pre-filled link using the **Compact URL Hash Format** below so the user can open it in one click.
   - A clean \`\`\`yaml code block as fallback (and for easy copy-paste).
2. Never invent icon IDs — strictly use IDs from the **Canonical Icon Catalog** below (or omit \`icon\`).
3. Standard French differential switches (\`interrupteur-differentiel\`) occupy **2 modules** (\`size: 2\`).
4. Use \`{}\` (in YAML) or an empty entry \`;;\` (in URL hash) for unused/blank breaker slots.
5. Max **15 modules** per row on A4 landscape (\`modules_per_row\` defaults to \`13\`).
6. Formats \`1.8cm\` and \`3cm-app\` have **no location band**: fold room names into \`label\` instead of using \`location\`.

---

## Formats
- \`3cm\` (default, 30 mm): icon (10 mm) + label (7 mm) + colored location band (13 mm). Standard modern panels (Schneider Resi9, Legrand Drivia, Lexman).
- \`1.8cm\` (18 mm): icon (10 mm) + colored label (8 mm). No location band.
- \`3cm-app\` (30 mm): large icon (18 mm) + label (12 mm). No location band.
- \`5cm\` (50 mm): large icon (18 mm) + label (10 mm) + colored location band (22 mm). Older panels.

---

## YAML / JSON Specification
(Valid JSON is also accepted directly by the parser.)

### Top-level keys
- \`title\`: string (optional, PDF document title)
- \`format\`: \`${FORMAT_NAMES.join("` | `")}\` (default \`3cm\`)
- \`modules_per_row\`: integer \`1..15\` (default \`13\`) or \`null\` (no blank padding)
- \`cut_marks\`: boolean (default \`true\`)
- \`rows\`: list of rows; each row is a list of modules (**required**)

### Module keys
- \`icon\`: canonical icon ID from catalog below (optional; inferred from \`label\` if exact match)
- \`label\`: string — short French circuit/appliance name
- \`location\`: string — room or details (use \`\\n\` for a line break; ignored in \`1.8cm\` / \`3cm-app\`)
- \`color\`: named color below or \`#rrggbb\` hex (default \`gris\`)
- \`size\`: integer >= 1 (default \`1\`; use \`2\` for double-width modules)

### Named Colors
${colorList}

Suggested convention by circuit type:
- \`gris\`: protections (différentiel, parafoudre, compteur)
- \`bleu\`: prises de courant
- \`vert\`: éclairage
- \`rouge\`: cuisson & gros électroménager (plaque, four)
- \`orange\`: chauffage, clim, chauffe-eau
- \`violet\`: borne VE, réseau, circuits spécialisés
- \`bleuvert\`: VMC, eau, extérieur

---

## Compact URL Hash Format (for clickable links without Base64)
You can generate a direct clickable link to open the panel immediately in the web editor:

\`\`\`text
${SITE_URL}/editeur#f=3cm&m=13&t=Mon+tableau&r=ROW1&r=ROW2
\`\`\`

Parameters (in the \`#\` fragment):
- \`f\`: format (\`3cm\`, \`1.8cm\`, \`3cm-app\`, \`5cm\`)
- \`m\`: \`modules_per_row\` (integer \`1..15\` or \`null\`)
- \`t\`: optional title (spaces as \`+\`)
- \`r\`: one parameter per row (repeat \`&r=...\` for each row)
  - Modules in a row are separated by \`;\`
  - Fields in a module are separated by \`|\`: \`icon|label|location|color|size\`
  - Omit trailing empty fields; use \`+\` for spaces and \`~n~\` (or \`%0A\`) for a line break inside \`location\`
  - Empty breaker slot: empty entry between semicolons (e.g. \`;;\`)
  - Avoid raw spaces, quotes, or parentheses so Markdown links \`[Ouvrir dans TableauFacile](...)\` never break.

Example clickable link:
\`${SITE_URL}/editeur#f=3cm&m=13&r=interrupteur-differentiel|Inter.+diff.|Type+A~n~40A+30mA||2;plaque-cuisson|Plaque+cuisson|Cuisine|rouge;prise|Prises|Cuisine|bleu;eclairage|Eclairage|Salon|vert\`

---

## YAML Example (3cm)
\`\`\`yaml
title: Mon tableau électrique
format: 3cm
modules_per_row: 13
rows:
  - - label: Interrupteur différentiel
      location: "Type A\\n40A 30mA"
      size: 2
    - label: Plaque de cuisson
      location: Cuisine
      color: rouge
    - icon: prise
      label: Prises Cuisine
      location: "Cuisine\\nCellier"
      color: bleu
    - {}
    - label: Éclairage
      location: Salon
      color: vert
\`\`\`

## YAML Example (1.8cm — no location band)
\`\`\`yaml
format: 1.8cm
modules_per_row: 13
rows:
  - - { icon: interrupteur-differentiel, label: Inter. diff., size: 2 }
    - { icon: prise, label: Prises Cuisine, color: bleu }
    - { icon: eclairage, label: Lum. Salon, color: vert }
\`\`\`

---

## Canonical Icon Catalog (${ICON_CATALOG.length} icons)
${iconsByCategory}
`;
}

function buildJsonSchema() {
  const iconIds = ICON_CATALOG.map((entry) => entry.id);
  const colorNames = Object.keys(COLORS).sort();

  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: `${SITE_URL}/schema.json`,
    title: "TableauFacile Panel Description",
    description:
      "Schema for TableauFacile (etiquettes) French electrical panel label descriptions.",
    type: "object",
    required: ["rows"],
    additionalProperties: false,
    properties: {
      title: {
        type: "string",
        description: "PDF document title (metadata only, not printed on strips).",
      },
      format: {
        type: "string",
        enum: Object.keys(FORMATS).sort(),
        default: "3cm",
        description: "Label strip height format.",
      },
      modules_per_row: {
        oneOf: [
          { type: "integer", minimum: 1, maximum: 15 },
          { type: "null" },
        ],
        default: 13,
        description:
          "Pad each row with blank modules to this width (max 15 on A4 landscape), or null for no padding.",
      },
      cut_marks: {
        type: "boolean",
        default: true,
        description: "Draw cutting guides and corner ticks on the PDF.",
      },
      rows: {
        type: "array",
        minItems: 1,
        description: "List of DIN rail rows from top to bottom.",
        items: {
          oneOf: [
            {
              type: "array",
              items: { $ref: "#/$defs/module" },
            },
            {
              type: "object",
              required: ["modules"],
              additionalProperties: false,
              properties: {
                modules: {
                  type: "array",
                  items: { $ref: "#/$defs/module" },
                },
              },
            },
          ],
        },
      },
    },
    $defs: {
      module: {
        oneOf: [
          { type: "null" },
          {
            type: "string",
            description: "Shorthand for a module with only a label (icon inferred if matched).",
          },
          {
            type: "object",
            additionalProperties: false,
            properties: {
              icon: {
                type: ["string", "null"],
                enum: [...iconIds, null],
                description: "Canonical icon ID (optional; inferred from label if omitted).",
              },
              label: {
                type: "string",
                description: "Circuit or appliance label printed under the icon.",
              },
              location: {
                type: "string",
                description:
                  "Room or extra notes in the colored band (supports \\n). Ignored in 1.8cm and 3cm-app.",
              },
              color: {
                oneOf: [
                  { type: "null" },
                  { type: "string", enum: colorNames },
                  { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
                ],
                description: "Named color or #rrggbb hex code.",
              },
              size: {
                type: "integer",
                minimum: 1,
                maximum: 15,
                default: 1,
                description: "Width in DIN modules (18 mm each). Use 2 for differential switches.",
              },
            },
          },
        ],
      },
    },
  };
}

mkdirSync(PUBLIC_DIR, { recursive: true });
writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), buildLlmsTxt(), "utf-8");
writeFileSync(
  path.join(PUBLIC_DIR, "schema.json"),
  JSON.stringify(buildJsonSchema(), null, 2) + "\n",
  "utf-8",
);

console.log(
  `Generated web/public/llms.txt and web/public/schema.json (${ICON_CATALOG.length} icons, ${FORMAT_NAMES.length} formats).`,
);
