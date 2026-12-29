import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { parseYaml } from "../src/panel.js";
import { serializePanelToYaml } from "../web/src/lib/serialize.js";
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
