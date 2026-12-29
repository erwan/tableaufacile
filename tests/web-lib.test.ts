import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { parseYaml } from "../src/panel.js";
import {
  buildAiPrompt,
  buildErrorFixPrompt,
  buildProviderUrl,
  encodePanelToHash,
  extractYamlFromAiResponse,
  parsePanelFromHash,
} from "../web/src/lib/ai.js";
import { serializePanelToYaml, YAML_EXPORT_HEADER } from "../web/src/lib/serialize.js";
import { PanelStore, type StorageLike } from "../web/src/lib/storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("YAML serializer round-trip", () => {
  it.each(["sample.yaml", "sample-1.8cm.yaml"])(
    "round-trips %s losslessly through parseYaml",
    (filename) => {
      const original = parseYaml(
        readFileSync(path.join(ROOT, filename), "utf-8"),
      );
      const serialized = serializePanelToYaml(original);
      const reparsed = parseYaml(serialized);

      expect(reparsed.title).toBe(original.title);
      expect(reparsed.format).toBe(original.format);
      expect(reparsed.modulesPerRow).toBe(original.modulesPerRow);
      expect(reparsed.cutMarks).toBe(original.cutMarks);
      expect(reparsed.rows).toEqual(original.rows);
    },
  );
});

describe("PanelStore (localStorage)", () => {
  it("seeds templates on first launch and persists CRUD operations", () => {
    const store = new PanelStore(createMemoryStorage());

    const seeded = store.ensureSeeded([
      { name: "Exemple 3cm", format: "3cm", rowCount: 4, yaml: "rows:\n  - - Prise\n" },
      { name: "Exemple 1.8cm", format: "1.8cm", rowCount: 2, yaml: "format: 1.8cm\nrows:\n  - - Four\n" },
    ]);

    expect(seeded.list).toHaveLength(2);
    expect(seeded.list[0]?.name).toBe("Exemple 3cm");
    expect(seeded.list[0]?.isSample).toBe(true);
    expect(store.hasUserPanels()).toBe(false);
    expect(seeded.activeId).toBe(seeded.list[0]?.id);

    // Rename promotes sample to user panel
    const renamed = store.renamePanel(seeded.activeId, "Maison");
    expect(renamed[0]?.name).toBe("Maison");
    expect(renamed[0]?.isSample).toBe(false);
    expect(store.hasUserPanels()).toBe(true);

    // Duplicate
    const dup = store.duplicatePanel(seeded.activeId);
    expect(dup?.name).toBe("Maison (copie)");
    expect(store.listPanels()).toHaveLength(3);

    // Save updated YAML
    store.savePanel(dup!.id, "format: 5cm\nrows:\n  - - Four\n", {
      format: "5cm",
      rowCount: 1,
    });
    expect(store.loadYaml(dup!.id)).toContain("format: 5cm");

    // Delete active switches to next panel
    const { list, nextActiveId } = store.deletePanel(dup!.id);
    expect(list).toHaveLength(2);
    expect(nextActiveId).toBe(list[0]?.id);
  });
});

describe("AI helpers & clickable URL hash import", () => {
  it("parses compact LLM hash format (#f=...&r=...) with size, empty slots, and line breaks", () => {
    const hash =
      "#f=3cm&m=13&t=Maison+Test&r=interrupteur-differentiel|Inter.+diff.|Type+A~n~40A+30mA||2;plaque-cuisson|Plaque|Cuisine|rouge;;prise|Prises|Salon|bleu&r=eclairage|Lumieres|Chambre|vert";

    const result = parsePanelFromHash(hash);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;

    expect(result.panel.title).toBe("Maison Test");
    expect(result.panel.format).toBe("3cm");
    expect(result.panel.modulesPerRow).toBe(13);
    expect(result.panel.rows).toHaveLength(2);

    const r1 = result.panel.rows[0]!;
    expect(r1[0]).toMatchObject({
      icon: "interrupteur-differentiel",
      label: "Inter. diff.",
      location: "Type A\n40A 30mA",
      size: 2,
    });
    expect(r1[1]).toMatchObject({
      icon: "plaque-cuisson",
      label: "Plaque",
      location: "Cuisine",
      color: "rouge",
      size: 1,
    });
    // Empty slot between ;;
    expect(r1[2]).toMatchObject({ icon: null, label: "", location: "", size: 1 });
    expect(r1[3]).toMatchObject({
      icon: "prise",
      label: "Prises",
      location: "Salon",
      color: "bleu",
    });

    const r2 = result.panel.rows[1]!;
    expect(r2[0]).toMatchObject({
      icon: "eclairage",
      label: "Lumieres",
      location: "Chambre",
      color: "vert",
    });
  });

  it("round-trips a Panel through encodePanelToHash -> parsePanelFromHash", () => {
    const original = parseYaml(
      readFileSync(path.join(ROOT, "sample.yaml"), "utf-8"),
    );
    const hash = encodePanelToHash(original);
    const reparsed = parsePanelFromHash(hash);

    expect(reparsed.kind).toBe("ok");
    if (reparsed.kind !== "ok") return;
    expect(reparsed.panel.format).toBe(original.format);
    expect(reparsed.panel.modulesPerRow).toBe(original.modulesPerRow);
    expect(reparsed.panel.rows).toEqual(original.rows);
  });

  it("parses #json= and #yaml= fallback hashes", () => {
    const jsonPayload = JSON.stringify({
      format: "1.8cm",
      modules_per_row: 6,
      rows: [[{ icon: "prise", label: "Prises", color: "bleu" }]],
    });
    const res = parsePanelFromHash(`#json=${encodeURIComponent(jsonPayload)}`);
    expect(res.kind).toBe("ok");
    if (res.kind !== "ok") return;
    expect(res.panel.format).toBe("1.8cm");
    expect(res.panel.rows[0]?.[0]?.icon).toBe("prise");
  });

  it("returns structured errors and YAML when a compact hash has an invalid icon", () => {
    const res = parsePanelFromHash("#f=3cm&r=unknown-widget|Test|Salon|bleu");
    expect(res.kind).toBe("error");
    if (res.kind !== "error") return;
    expect(res.errors[0]).toContain("unknown icon");
    expect(res.yaml).toContain("unknown-widget");
  });

  it("extracts YAML from fenced LLM replies and leaves plain YAML untouched", () => {
    const aiReply =
      "Voici votre tableau :\n\n```yaml\nformat: 3cm\nrows:\n  - - Prise de courant\n```\n\nBon bricolage !";
    const extracted = extractYamlFromAiResponse(aiReply);
    expect(extracted.extracted).toBe(true);
    expect(extracted.text).toBe("format: 3cm\nrows:\n  - - Prise de courant\n");

    const plain = "format: 3cm\nrows:\n  - - Four\n";
    const untouched = extractYamlFromAiResponse(plain);
    expect(untouched.extracted).toBe(false);
    expect(untouched.text).toBe(plain);
  });

  it("builds short llms.txt prompts by default and full inline prompts on demand", () => {
    const shortPrompt = buildAiPrompt({
      mode: "photo",
      format: "1.8cm",
      modulesPerRow: 13,
      includeClickableLink: true,
    });
    expect(shortPrompt).toContain("https://tableaufacile.caffeinelab.net/llms.txt");
    expect(shortPrompt).toContain("1.8cm");
    expect(shortPrompt).toContain("Ouvrir dans TableauFacile");
    expect(shortPrompt.length).toBeLessThan(1000);
    expect(buildProviderUrl("chatgpt", shortPrompt)).toContain("https://chatgpt.com/?q=");
    expect(buildProviderUrl("claude", shortPrompt)).toContain("https://claude.ai/new?q=");

    const inlinePrompt = buildAiPrompt({
      mode: "photo",
      format: "1.8cm",
      modulesPerRow: 13,
      includeClickableLink: true,
      inlineSpec: true,
    });
    expect(inlinePrompt).toContain("interrupteur-differentiel");
    expect(inlinePrompt).toContain("n'a PAS de bandeau");
    expect(buildProviderUrl("chatgpt", inlinePrompt)).toBe("https://chatgpt.com/");

    const fixPrompt = buildErrorFixPrompt(
      ["row 1, module 2: unknown icon 'oven'"],
      "rows:\n  - - icon: oven\n",
    );
    expect(fixPrompt).toContain("unknown icon 'oven'");
    expect(fixPrompt).toContain("icon: oven");
  });

  it("prepends schema and llms.txt header when includeHeader is enabled", () => {
    const p = parseYaml("rows:\n  - - Four\n");
    const withHeader = serializePanelToYaml(p, { includeHeader: true });
    expect(withHeader.startsWith(YAML_EXPORT_HEADER)).toBe(true);
    expect(parseYaml(withHeader).rows).toEqual(p.rows);
  });
});
