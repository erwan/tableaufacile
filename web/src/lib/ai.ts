/**
 * Zero-cost "Bring Your Own AI" helpers:
 * - Compact URL hash import/export for LLM-generated clickable links (#f=...&r=...)
 * - Fallback #json= and #yaml= hash import
 * - Smart paste sanitizer that strips ```yaml / ```json fences and AI prose
 * - Tailored French prompt builders (photo, free-text, edit current panel, error repair)
 */

import { stringify } from "yaml";

import { COLORS, FORMAT_NAMES, type FormatName } from "../../../src/constants.js";
import { ICON_CATALOG, ICON_CATEGORIES } from "../../../src/icons.js";
import { PanelError, parse, parseYaml, type Panel } from "../../../src/panel.js";
import { isEmptyModule, serializePanelToYaml, trimTrailingBlanks } from "./serialize.js";

export const SITE_URL = "https://tableaufacile.caffeinelab.net";

export type AiPromptMode = "photo" | "text" | "edit";

export type HashImportResult =
  | { kind: "none" }
  | { kind: "ok"; panel: Panel; yaml: string }
  | { kind: "error"; yaml: string; errors: string[] };

function decodeCompactField(raw: string): string {
  return raw
    .replace(/~n~/gi, "\n")
    .replace(/\\n/g, "\n")
    .trim();
}

function normalizeFormatToken(raw: string): string {
  return raw.trim().toLowerCase().replace(",", ".");
}

function parseCompactModuleToken(token: string): Record<string, unknown> {
  const trimmed = token.trim();
  if (!trimmed || trimmed === "{}") {
    return {};
  }

  const parts = trimmed.split("|");
  const icon = (parts[0] ?? "").trim();
  const label = decodeCompactField(parts[1] ?? "");
  const location = decodeCompactField(parts[2] ?? "");
  const color = (parts[3] ?? "").trim().toLowerCase();
  const sizeRaw = (parts[4] ?? "").trim();

  const mod: Record<string, unknown> = {};
  if (icon) mod.icon = icon;
  if (label) mod.label = label;
  if (location) mod.location = location;
  if (color) mod.color = color;
  if (sizeRaw) {
    const parsedSize = Number(sizeRaw);
    mod.size = Number.isFinite(parsedSize) ? parsedSize : sizeRaw;
  }
  return mod;
}

/**
 * Parse a panel from `window.location.hash`.
 *
 * Supported formats:
 * - Compact LLM-friendly format:
 *   `#f=3cm&m=13&t=Mon+tableau&r=interrupteur-differentiel|Inter.+diff.|Type+A||2;prise|Prises|Cuisine|bleu`
 * - URL-encoded JSON: `#json={...}`
 * - URL-encoded YAML: `#yaml=...`
 */
export function parsePanelFromHash(hash: string): HashImportResult {
  const clean = hash.replace(/^#/, "").trim();
  if (!clean) {
    return { kind: "none" };
  }

  const params = new URLSearchParams(clean);

  // 1. #json=...
  const jsonParam = params.get("json");
  if (jsonParam !== null) {
    try {
      const parsed = parseYaml(jsonParam);
      return { kind: "ok", panel: parsed, yaml: serializePanelToYaml(parsed) };
    } catch (err) {
      const errors = err instanceof PanelError ? err.problems : [String(err)];
      return { kind: "error", yaml: jsonParam, errors };
    }
  }

  // 2. #yaml=...
  const yamlParam = params.get("yaml");
  if (yamlParam !== null) {
    try {
      const parsed = parseYaml(yamlParam);
      return { kind: "ok", panel: parsed, yaml: serializePanelToYaml(parsed) };
    } catch (err) {
      const errors = err instanceof PanelError ? err.problems : [String(err)];
      return { kind: "error", yaml: yamlParam, errors };
    }
  }

  // 3. Compact format: #f=...&m=...&t=...&r=...&r=...
  const rowParams = params.getAll("r");
  if (rowParams.length === 0) {
    return { kind: "none" };
  }

  const doc: Record<string, unknown> = {};
  const titleParam = params.get("t") ?? params.get("title");
  if (titleParam && titleParam.trim()) {
    doc.title = titleParam.trim();
  }

  const formatParam = params.get("f") ?? params.get("format");
  if (formatParam && formatParam.trim()) {
    doc.format = normalizeFormatToken(formatParam);
  }

  const mprParam = params.get("m") ?? params.get("modules_per_row");
  if (mprParam !== null && mprParam.trim() !== "") {
    const lower = mprParam.trim().toLowerCase();
    if (lower === "null" || lower === "none" || lower === "false") {
      doc.modules_per_row = null;
    } else {
      const num = Number(lower);
      doc.modules_per_row = Number.isFinite(num) ? num : mprParam;
    }
  }

  const cutParam = params.get("cut_marks");
  if (cutParam !== null) {
    doc.cut_marks = cutParam.toLowerCase() !== "false" && cutParam !== "0";
  }

  doc.rows = rowParams.map((rowStr) => {
    if (!rowStr.trim()) return [];
    return rowStr.split(";").map(parseCompactModuleToken);
  });

  try {
    const parsed = parse(doc);
    return { kind: "ok", panel: parsed, yaml: serializePanelToYaml(parsed) };
  } catch (err) {
    const errors = err instanceof PanelError ? err.problems : [String(err)];
    const fallbackYaml = stringify(doc, { indent: 2, lineWidth: 100, nullStr: "null" });
    return { kind: "error", yaml: fallbackYaml, errors };
  }
}

function encodeCompactField(value: string): string {
  return value.replace(/\r?\n/g, "~n~").replace(/[|;&]/g, " ");
}

/**
 * Encode a Panel into the compact LLM-friendly URL hash (`#f=...&r=...`).
 */
export function encodePanelToHash(panel: Panel): string {
  const params = new URLSearchParams();
  params.set("f", panel.format);
  params.set(
    "m",
    panel.modulesPerRow === null ? "null" : String(panel.modulesPerRow),
  );
  if (panel.title.trim()) {
    params.set("t", panel.title.trim());
  }
  if (!panel.cutMarks) {
    params.set("cut_marks", "false");
  }

  for (const row of panel.rows) {
    const trimmed = panel.modulesPerRow !== null ? trimTrailingBlanks(row) : row;
    const encodedRow = trimmed
      .map((mod) => {
        if (isEmptyModule(mod)) return "";
        const fields = [
          mod.icon ?? "",
          encodeCompactField(mod.label),
          encodeCompactField(mod.location),
          mod.color ?? "",
          mod.size > 1 ? String(mod.size) : "",
        ];
        while (fields.length > 0 && fields[fields.length - 1] === "") {
          fields.pop();
        }
        return fields.join("|");
      })
      .join(";");
    params.append("r", encodedRow);
  }

  return `#${params.toString()}`;
}

/**
 * Extract YAML (or JSON) from an LLM reply that may wrap code in Markdown
 * fences (```yaml ... ```) and surrounding conversational text.
 */
export function extractYamlFromAiResponse(raw: string): {
  text: string;
  extracted: boolean;
} {
  const fencedRegex = /```(?:ya?ml|json)?[ \t]*\r?\n([\s\S]*?)```/gi;
  const matches: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = fencedRegex.exec(raw)) !== null) {
    const body = match[1]?.trim();
    if (body) matches.push(body);
  }

  if (matches.length === 0) {
    return { text: raw, extracted: false };
  }

  // Prefer the first block that looks like a TableauFacile panel (`rows:`),
  // otherwise fall back to the longest fenced block.
  const panelMatch =
    matches.find((block) => /(?:^|\n)\s*["']?rows["']?\s*:/m.test(block)) ??
    matches.reduce((best, cur) => (cur.length > best.length ? cur : best));

  return { text: panelMatch + "\n", extracted: true };
}

function formatIconCatalogForPrompt(): string {
  return ICON_CATEGORIES.map((cat) => {
    const ids = ICON_CATALOG.filter((entry) => entry.category === cat.id).map(
      (entry) => entry.id,
    );
    return `- ${cat.label} : ${ids.join(", ")}`;
  }).join("\n");
}

export interface BuildAiPromptOptions {
  mode: AiPromptMode;
  format: FormatName;
  modulesPerRow: number | null;
  currentYaml?: string;
  includeClickableLink?: boolean;
  /** Embed full rules + icon catalog instead of linking to /llms.txt (for offline AIs). */
  inlineSpec?: boolean;
  siteUrl?: string;
}

export type AiProviderId = "chatgpt" | "gemini" | "claude" | "mistral";

const MAX_QUERY_PROMPT_LEN = 2000;

/**
 * Return the launch URL for an AI provider, pre-filling `?q=` when supported
 * and the prompt fits safely in a query string.
 */
export function buildProviderUrl(provider: AiProviderId, prompt: string): string {
  const canPrefill = prompt.length <= MAX_QUERY_PROMPT_LEN;
  switch (provider) {
    case "chatgpt":
      return canPrefill
        ? `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`
        : "https://chatgpt.com/";
    case "claude":
      return canPrefill
        ? `https://claude.ai/new?q=${encodeURIComponent(prompt)}`
        : "https://claude.ai/new";
    case "gemini":
      return "https://gemini.google.com/app";
    case "mistral":
      return "https://chat.mistral.ai/chat";
  }
}

/**
 * Build a ready-to-paste French prompt for ChatGPT, Gemini, Claude, or Mistral Le Chat.
 *
 * By default (`inlineSpec: false`), generates a short prompt pointing to the public
 * `/llms.txt` spec so it stays readable and fits into `?q=` pre-fill URLs.
 */
export function buildAiPrompt(options: BuildAiPromptOptions): string {
  const {
    mode,
    format,
    modulesPerRow,
    currentYaml = "",
    includeClickableLink = true,
    inlineSpec = false,
    siteUrl = SITE_URL,
  } = options;

  const noLocation = format === "1.8cm" || format === "3cm-app";
  const mprLabel = modulesPerRow === null ? "null" : String(modulesPerRow);
  const docsUrl = `${SITE_URL}/llms.txt`;

  const taskHeader =
    mode === "photo"
      ? "À partir de la photo de mon tableau électrique que je vais te partager, génère mes étiquettes (lis chaque rangée de haut en bas, de gauche à droite ; si un disjoncteur est illisible, mets \"À vérifier\" plutôt que d'inventer)."
      : mode === "edit"
        ? "Modifie le YAML de mon tableau électrique ci-dessous selon mes instructions, en gardant un fichier 100 % valide."
        : "À partir de ma description libre ci-dessous, génère les étiquettes de mon tableau électrique.";

  const currentYamlSection =
    mode === "edit" && currentYaml.trim()
      ? `\nYAML actuel :\n\`\`\`yaml\n${currentYaml.trim()}\n\`\`\`\n\nModifications souhaitées :\n[Ex. : passer en 1.8cm, regrouper les couleurs par type de circuit, raccourcir les libellés...]\n`
      : mode === "text"
        ? "\nMa description :\n[Ex. : Rangée 1 : diff 40A type A, 32A plaques cuisine, 20A four, 16A prises cuisine, 10A lumières salon...]\n"
        : "";

  if (!inlineSpec) {
    const outputInstruction = includeClickableLink
      ? `Réponds avec :\n1. Un lien cliquable [Ouvrir dans TableauFacile](${siteUrl}/editeur#f=${format}&m=${mprLabel}&r=...) au format compact décrit dans la doc.\n2. Le bloc \`\`\`yaml complet en secours.`
      : "Réponds uniquement avec un bloc ```yaml valide prêt à copier-coller.";

    const formatNote = noLocation
      ? ` (sans bandeau location : mets la pièce dans label)`
      : "";

    return `Lis d'abord la spécification TableauFacile sur ${docsUrl} (ne jamais inventer d'icône hors du catalogue).

${taskHeader}

Paramètres : format \`${format}\`${formatNote}, \`modules_per_row: ${mprLabel}\`.
${outputInstruction}
${currentYamlSection}`.trim();
  }

  const colorNames = Object.keys(COLORS).sort().join(" | ");

  const linkSection = includeClickableLink
    ? `
FORMAT DE SORTIE SOUHAITÉ :
1. Commence par un lien cliquable Markdown : [Ouvrir dans TableauFacile](${siteUrl}/editeur#f=${format}&m=${mprLabel}&r=...)
   - Syntaxe du hash : un paramètre \`&r=...\` par rangée.
   - Dans chaque rangée, sépare les modules par \`;\` (emplacement vide = \`;;\`).
   - Dans chaque module, sépare les champs par \`|\` dans l'ordre : \`icon|label|location|color|size\` (omets les champs vides en fin de module).
   - Remplace les espaces par \`+\` et les retours à la ligne dans \`location\` par \`~n~\`. N'utilise pas d'espaces bruts, de guillemets ni de parenthèses dans l'URL.
   - Exemple : ${siteUrl}/editeur#f=3cm&m=13&r=interrupteur-differentiel|Inter.+diff.|Type+A~n~40A+30mA||2;plaque-cuisson|Plaque+cuisson|Cuisine|rouge;prise|Prises|Cuisine|bleu
2. Donne ensuite le fichier complet dans un bloc \`\`\`yaml en secours (pour copier-coller).`
    : `
FORMAT DE SORTIE SOUHAITÉ :
Réponds uniquement avec un bloc \`\`\`yaml valide et prêt à copier-coller.`;

  return `Tu es un assistant spécialisé dans TableauFacile (générateur d'étiquettes pour tableau électrique français au pas DIN 18 mm).
${taskHeader}

RÈGLES STRICTES :
- Format demandé : \`${format}\` (valeurs possibles : ${FORMAT_NAMES.join(", ")}).
- Largeur de rangée (\`modules_per_row\`) : \`${mprLabel}\` (max 15 modules sur A4 paysage).
- Clés d'un module : \`icon\`, \`label\`, \`location\`, \`color\`, \`size\`. Emplacement vide : \`{}\`.
- Les interrupteurs différentiels font généralement 2 modules (\`size: 2\`).
${
  noLocation
    ? `- IMPORTANT : le format \`${format}\` n'a PAS de bandeau \`location\`. Intègre la pièce directement dans \`label\` (ex. "Prises Cuisine") et laisse \`location\` vide.`
    : "- Utilise `location` pour la pièce ou les caractéristiques (`\\n` pour un retour à la ligne)."
}
- Couleurs autorisées : ${colorNames} (ou code hex \`#rrggbb\`).
  Convention conseillée : protections = \`gris\`, prises = \`bleu\`, éclairage = \`vert\`, cuisson/électroménager = \`rouge\`, chauffage/eau chaude = \`orange\`, borne VE/réseau = \`violet\`, VMC/eau/extérieur = \`bleuvert\`.
- N'invente JAMAIS un nom d'icône : choisis strictement dans le catalogue ci-dessous (ou omets \`icon\`).

CATALOGUE DES ${ICON_CATALOG.length} ICÔNES VALIDES :
${formatIconCatalogForPrompt()}
${linkSection}
${currentYamlSection}`.trim();
}

/**
 * Build a ready-to-paste repair prompt when TableauFacile reports YAML validation errors.
 */
export function buildErrorFixPrompt(errors: string[], yamlText: string): string {
  const bullets = errors.map((e) => `- ${e}`).join("\n");
  return `Le YAML que tu m'as fourni contient les erreurs suivantes dans TableauFacile :
${bullets}

Corrige uniquement ces erreurs (en respectant le catalogue d'icônes et les couleurs valides) et renvoie le lien cliquable mis à jour ainsi que le bloc \`\`\`yaml complet.

YAML à corriger :
\`\`\`yaml
${yamlText.trim()}
\`\`\``;
}
