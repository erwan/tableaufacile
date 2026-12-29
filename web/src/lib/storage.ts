/**
 * Versioned localStorage persistence for multiple saved panels.
 */

import type { FormatName } from "../../../src/constants.js";

const PREFIX = "tableaufacile:v1";
const INDEX_KEY = `${PREFIX}:index`;
const ACTIVE_KEY = `${PREFIX}:activeId`;
const panelKey = (id: string) => `${PREFIX}:panel:${id}`;

export interface StoredPanelMeta {
  id: string;
  name: string;
  format: FormatName;
  rowCount: number;
  updatedAt: number;
  isSample?: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SeedTemplate {
  name: string;
  format: FormatName;
  rowCount: number;
  yaml: string;
}

function getDefaultStorage(): StorageLike {
  return window.localStorage;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().slice(0, 8);
  }
  return Math.random().toString(36).slice(2, 10);
}

export class PanelStore {
  private readonly storage: StorageLike;

  constructor(storage: StorageLike = getDefaultStorage()) {
    this.storage = storage;
  }

  listPanels(): StoredPanelMeta[] {
    try {
      const raw = this.storage.getItem(INDEX_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (item): item is StoredPanelMeta =>
          typeof item === "object" &&
          item !== null &&
          typeof item.id === "string" &&
          typeof item.name === "string",
      );
    } catch {
      return [];
    }
  }

  private saveIndex(list: StoredPanelMeta[]): void {
    this.storage.setItem(INDEX_KEY, JSON.stringify(list));
  }

  getActiveId(): string | null {
    try {
      return this.storage.getItem(ACTIVE_KEY);
    } catch {
      return null;
    }
  }

  setActiveId(id: string): void {
    this.storage.setItem(ACTIVE_KEY, id);
  }

  loadYaml(id: string): string | null {
    try {
      return this.storage.getItem(panelKey(id));
    } catch {
      return null;
    }
  }

  createPanel(
    name: string,
    yaml: string,
    format: FormatName,
    rowCount: number,
    options?: { isSample?: boolean },
  ): StoredPanelMeta {
    const meta: StoredPanelMeta = {
      id: generateId(),
      name: name.trim() || "Nouveau tableau",
      format,
      rowCount,
      updatedAt: Date.now(),
      ...(options?.isSample ? { isSample: true } : {}),
    };
    const list = [meta, ...this.listPanels()];
    this.storage.setItem(panelKey(meta.id), yaml);
    this.saveIndex(list);
    this.setActiveId(meta.id);
    return meta;
  }

  savePanel(
    id: string,
    yaml: string,
    updates: Partial<Pick<StoredPanelMeta, "name" | "format" | "rowCount">>,
  ): StoredPanelMeta[] {
    this.storage.setItem(panelKey(id), yaml);
    const list = this.listPanels().map((item) =>
      item.id === id
        ? {
            ...item,
            ...updates,
            name: updates.name !== undefined ? updates.name.trim() || item.name : item.name,
            updatedAt: Date.now(),
            isSample: false,
          }
        : item,
    );
    this.saveIndex(list);
    return list;
  }

  renamePanel(id: string, name: string): StoredPanelMeta[] {
    const clean = name.trim();
    if (!clean) return this.listPanels();
    const list = this.listPanels().map((item) =>
      item.id === id ? { ...item, name: clean, updatedAt: Date.now(), isSample: false } : item,
    );
    this.saveIndex(list);
    return list;
  }

  duplicatePanel(id: string): StoredPanelMeta | null {
    const existing = this.listPanels().find((item) => item.id === id);
    const yaml = this.loadYaml(id);
    if (!existing || yaml === null) return null;
    return this.createPanel(
      `${existing.name} (copie)`,
      yaml,
      existing.format,
      existing.rowCount,
    );
  }

  deletePanel(id: string): { list: StoredPanelMeta[]; nextActiveId: string | null } {
    this.storage.removeItem(panelKey(id));
    const list = this.listPanels().filter((item) => item.id !== id);
    this.saveIndex(list);
    const currentActive = this.getActiveId();
    const nextActiveId =
      currentActive === id ? (list[0]?.id ?? null) : currentActive;
    if (nextActiveId) {
      this.setActiveId(nextActiveId);
    } else {
      this.storage.removeItem(ACTIVE_KEY);
    }
    return { list, nextActiveId };
  }

  /**
   * Ensure at least one panel exists on first launch by seeding starter templates.
   */
  ensureSeeded(templates: SeedTemplate[]): {
    list: StoredPanelMeta[];
    activeId: string;
  } {
    let list = this.listPanels();
    if (list.length === 0) {
      for (const tpl of [...templates].reverse()) {
        this.createPanel(tpl.name, tpl.yaml, tpl.format, tpl.rowCount, { isSample: true });
      }
      list = this.listPanels();
    }
    const storedActive = this.getActiveId();
    const activeId =
      storedActive && list.some((p) => p.id === storedActive)
        ? storedActive
        : list[0]!.id;
    this.setActiveId(activeId);
    return { list, activeId };
  }

  hasUserPanels(): boolean {
    return this.listPanels().some((p) => !p.isSample);
  }
}
