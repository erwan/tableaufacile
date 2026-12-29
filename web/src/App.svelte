<script lang="ts">
  import { onMount } from "svelte";
  import sample18Yaml from "../../sample-1.8cm.yaml?raw";
  import sampleYaml from "../../sample.yaml?raw";

  import {
    MAX_MODULES_PER_ROW,
    PanelError,
    parseYaml,
    type Module,
    type Panel,
  } from "../../src/panel.js";
  import { FORMATS_WITHOUT_LOCATION, type FormatName } from "../../src/constants.js";
  import AiPromptModal from "./components/AiPromptModal.svelte";
  import FrontPage from "./components/FrontPage.svelte";
  import HelpGuideModal from "./components/HelpGuideModal.svelte";
  import ModuleInspector from "./components/ModuleInspector.svelte";
  import PanelCanvas, { type Selection } from "./components/PanelCanvas.svelte";
  import PdfPreviewModal from "./components/PdfPreviewModal.svelte";
  import TopBar from "./components/TopBar.svelte";
  import YamlDrawer from "./components/YamlDrawer.svelte";
  import { parsePanelFromHash } from "./lib/ai.js";
  import { downloadBlob, generatePanelPdf, slugifyFilename } from "./lib/pdf.js";
  import {
    clonePanel,
    isEmptyModule,
    padRow,
    serializePanelToYaml,
  } from "./lib/serialize.js";
  import { PanelStore, type StoredPanelMeta } from "./lib/storage.js";

  function createBlankYaml(format: FormatName): string {
    if (FORMATS_WITHOUT_LOCATION.has(format)) {
      return `title: Mon tableau électrique
format: ${format}
modules_per_row: 13
rows:
  - - icon: interrupteur-differentiel
      label: Inter. diff.
      size: 2
    - icon: prise
      label: Prises Cuisine
      color: bleu
    - icon: eclairage
      label: Lum. Salon
      color: vert
`;
    }
    return `title: Mon tableau électrique
format: ${format}
modules_per_row: 13
rows:
  - - label: Interrupteur différentiel
      location: "Type A\\n40A 30mA"
      size: 2
    - label: Prise de courant
      location: Cuisine
      color: bleu
    - label: Éclairage
      location: Salon
      color: vert
`;
  }

  type RouteView = "home" | "editor";

  function readRouteFromLocation(): RouteView {
    const path = window.location.pathname.replace(/\/+$/, "");
    return path === "/editeur" ? "editor" : "home";
  }

  const store = new PanelStore();
  const initialSeed = store.ensureSeeded([
    { name: "Exemple complet (3cm)", format: "3cm", rowCount: 4, yaml: sampleYaml },
    { name: "Exemple compact (1.8cm)", format: "1.8cm", rowCount: 4, yaml: sample18Yaml },
  ]);

  function loadInitialPanel(id: string): { panel: Panel; yaml: string } {
    const raw = store.loadYaml(id) ?? sampleYaml;
    try {
      return { panel: parseYaml(raw), yaml: raw };
    } catch {
      return { panel: parseYaml(sampleYaml), yaml: sampleYaml };
    }
  }

  const boot = loadInitialPanel(initialSeed.activeId);

  let view = $state<RouteView>(readRouteFromLocation());
  let panels = $state<StoredPanelMeta[]>(initialSeed.list);
  let activeId = $state<string>(initialSeed.activeId);
  let panel = $state<Panel>(boot.panel);
  let yamlText = $state<string>(boot.yaml);
  let yamlErrors = $state<string[]>([]);
  let yamlOpen = $state<boolean>(false);
  let helpOpen = $state<boolean>(false);
  let aiModalOpen = $state<boolean>(false);
  let hashToastMessage = $state<string | null>(null);
  let downloadToastVisible = $state<boolean>(false);
  let selection = $state<Selection | null>({ rowIndex: 0, moduleIndex: 0 });
  let saveStatus = $state<"saved" | "saving" | "error">("saved");
  let isGeneratingPdf = $state<boolean>(false);
  let pdfError = $state<string | null>(null);
  let previewUrl = $state<string | null>(null);
  let previewPages = $state<number>(1);
  let isDraggingFile = $state<boolean>(false);

  // Undo / redo stacks
  let undoStack = $state<Panel[]>([]);
  let redoStack = $state<Panel[]>([]);

  let fileInputEl: HTMLInputElement | undefined;
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let yamlTimer: ReturnType<typeof setTimeout> | undefined;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const activeMeta = $derived(panels.find((p) => p.id === activeId) ?? null);
  const userPanels = $derived(panels.filter((p) => !p.isSample));

  function navigate(next: RouteView) {
    if (view !== next) {
      view = next;
      const targetPath = next === "editor" ? "/editeur" : "/";
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, "", targetPath);
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  function handlePopState() {
    view = readRouteFromLocation();
  }

  function applyHashImport(rawHash: string) {
    const result = parsePanelFromHash(rawHash);
    if (result.kind === "none") return;

    // Clean the hash immediately so reload doesn't duplicate the import
    const targetPath = "/editeur";
    window.history.replaceState({}, "", targetPath);
    view = "editor";

    if (result.kind === "ok") {
      const name = result.panel.title.trim() || "Tableau importé (lien)";
      const created = store.createPanel(
        name,
        result.yaml,
        result.panel.format,
        result.panel.rows.length,
      );
      panels = store.listPanels();
      selectStoredPanel(created.id);
      hashToastMessage = `Tableau « ${name} » importé depuis le lien !`;
      setTimeout(() => {
        hashToastMessage = null;
      }, 5000);
    } else {
      yamlOpen = true;
      yamlText = result.yaml;
      yamlErrors = result.errors;
    }
  }

  onMount(() => {
    if (window.location.hash) {
      applyHashImport(window.location.hash);
    }
  });
  const selectedRow = $derived(
    selection ? (panel.rows[selection.rowIndex] ?? null) : null,
  );
  const selectedModule = $derived(
    selection && selectedRow ? (selectedRow[selection.moduleIndex] ?? null) : null,
  );
  const totalModules = $derived(panel.rows.reduce((sum, r) => sum + r.length, 0));

  function recomputeWarnings(p: Panel): void {
    p.warnings = [];
    if (FORMATS_WITHOUT_LOCATION.has(p.format)) {
      let dropped = 0;
      for (const row of p.rows) {
        for (const mod of row) {
          if (mod.location) dropped++;
        }
      }
      if (dropped > 0) {
        p.warnings.push(
          `format '${p.format}' has no location band: ${dropped} 'location' value(s) will not be printed`,
        );
      }
    }
  }

  function scheduleSave(nextYaml: string, nextPanel: Panel) {
    saveStatus = "saving";
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        panels = store.savePanel(activeId, nextYaml, {
          format: nextPanel.format,
          rowCount: nextPanel.rows.length,
        });
        saveStatus = "saved";
      } catch {
        saveStatus = "error";
      }
    }, 250);
  }

  function commitVisualChange(mutator: (draft: Panel) => void) {
    undoStack = [...undoStack.slice(-39), clonePanel(panel)];
    redoStack = [];
    const next = clonePanel(panel);
    mutator(next);
    recomputeWarnings(next);
    panel = next;
    yamlErrors = [];
    yamlText = serializePanelToYaml(next);
    scheduleSave(yamlText, next);
  }

  function handleUndo() {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    redoStack = [...redoStack, clonePanel(panel)];
    undoStack = undoStack.slice(0, -1);
    panel = prev;
    yamlErrors = [];
    yamlText = serializePanelToYaml(prev);
    scheduleSave(yamlText, prev);
  }

  function handleRedo() {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    undoStack = [...undoStack, clonePanel(panel)];
    redoStack = redoStack.slice(0, -1);
    panel = next;
    yamlErrors = [];
    yamlText = serializePanelToYaml(next);
    scheduleSave(yamlText, next);
  }

  function selectStoredPanel(id: string) {
    const loaded = loadInitialPanel(id);
    activeId = id;
    store.setActiveId(id);
    panel = loaded.panel;
    yamlText = loaded.yaml;
    yamlErrors = [];
    undoStack = [];
    redoStack = [];
    selection = panel.rows[0]?.[0] ? { rowIndex: 0, moduleIndex: 0 } : null;
  }

  function handleCreatePanel(
    template: "blank" | "sample-3cm" | "sample-1.8cm",
    format: FormatName = "3cm",
  ) {
    const yaml =
      template === "sample-3cm"
        ? sampleYaml
        : template === "sample-1.8cm"
          ? sample18Yaml
          : createBlankYaml(format);
    const name =
      template === "sample-3cm"
        ? "Exemple 3cm"
        : template === "sample-1.8cm"
          ? "Exemple 1.8cm"
          : `Tableau ${panels.length + 1} (${format})`;
    const parsed = parseYaml(yaml);
    const created = store.createPanel(name, yaml, parsed.format, parsed.rows.length);
    panels = store.listPanels();
    selectStoredPanel(created.id);
  }

  function handleStartBlankFromHome(format: FormatName) {
    handleCreatePanel("blank", format);
    navigate("editor");
  }

  function handleStartSampleFromHome() {
    const samplePanel = panels.find((p) => p.isSample && p.format === "3cm") ?? panels[0];
    if (samplePanel) {
      selectStoredPanel(samplePanel.id);
    } else {
      handleCreatePanel("sample-3cm");
    }
    navigate("editor");
  }

  function handleResumeFromHome(id: string) {
    selectStoredPanel(id);
    navigate("editor");
  }

  function handleRenamePanel(id: string, name: string) {
    panels = store.renamePanel(id, name);
  }

  function handleDuplicatePanel(id: string) {
    const dup = store.duplicatePanel(id);
    if (!dup) return;
    panels = store.listPanels();
    selectStoredPanel(dup.id);
  }

  function handleDeletePanel(id: string) {
    const { list, nextActiveId } = store.deletePanel(id);
    panels = list;
    if (nextActiveId) {
      selectStoredPanel(nextActiveId);
    }
  }

  function handleChangeFormat(fmt: FormatName) {
    commitVisualChange((draft) => {
      draft.format = fmt;
    });
  }

  function handleUpdatePanelMeta(
    patch: Partial<Pick<Panel, "title" | "modulesPerRow" | "cutMarks">>,
  ) {
    commitVisualChange((draft) => {
      if (patch.title !== undefined) draft.title = patch.title;
      if (patch.cutMarks !== undefined) draft.cutMarks = patch.cutMarks;
      if (patch.modulesPerRow !== undefined) {
        draft.modulesPerRow = patch.modulesPerRow;
        draft.rows = draft.rows.map((r) => padRow(r, draft.modulesPerRow));
      }
    });
  }

  function handleUpdateModule(patch: Partial<Module>) {
    if (!selection) return;
    const { rowIndex, moduleIndex } = selection;
    commitVisualChange((draft) => {
      const row = draft.rows[rowIndex];
      const mod = row?.[moduleIndex];
      if (!row || !mod) return;

      // Clamp size so row never exceeds MAX_MODULES_PER_ROW
      if (patch.size !== undefined) {
        const otherUsed = row.reduce(
          (sum, m, idx) => (idx === moduleIndex ? sum : sum + m.size),
          0,
        );
        const maxAllowed = Math.max(1, MAX_MODULES_PER_ROW - otherUsed);
        patch.size = Math.min(patch.size, maxAllowed);
      }

      Object.assign(mod, patch);
      if (draft.modulesPerRow !== null) {
        draft.rows[rowIndex] = padRow(row, draft.modulesPerRow);
      }
    });
  }

  function handleAddModule(rowIndex: number) {
    let nextModuleIdx = 0;
    commitVisualChange((draft) => {
      const row = draft.rows[rowIndex];
      if (!row) return;
      // Insert into first trailing blank slot if padded, otherwise append
      const firstTrailingBlank = (() => {
        let idx = row.length;
        while (idx > 0 && isEmptyModule(row[idx - 1]!)) idx--;
        return idx < row.length ? idx : -1;
      })();

      const newMod: Module = {
        icon: "prise",
        label: "Prise de courant",
        location: "",
        color: "bleu",
        size: 1,
      };

      if (firstTrailingBlank !== -1) {
        row[firstTrailingBlank] = newMod;
        nextModuleIdx = firstTrailingBlank;
      } else {
        const used = row.reduce((s, m) => s + m.size, 0);
        if (used >= MAX_MODULES_PER_ROW) return;
        row.push(newMod);
        nextModuleIdx = row.length - 1;
        if (draft.modulesPerRow !== null && used + 1 > draft.modulesPerRow) {
          draft.modulesPerRow = used + 1;
        }
      }
    });
    selection = { rowIndex, moduleIndex: nextModuleIdx };
  }

  function handleAddRow() {
    const newIndex = panel.rows.length;
    commitVisualChange((draft) => {
      const base: Module[] = [
        {
          icon: "interrupteur-differentiel",
          label: "Interrupteur différentiel",
          location: "Type AC 30mA",
          color: null,
          size: 2,
        },
      ];
      draft.rows.push(padRow(base, draft.modulesPerRow));
    });
    selection = { rowIndex: newIndex, moduleIndex: 0 };
  }

  function handleDuplicateRow(rowIndex: number) {
    commitVisualChange((draft) => {
      const row = draft.rows[rowIndex];
      if (!row) return;
      draft.rows.splice(
        rowIndex + 1,
        0,
        row.map((m) => ({ ...m })),
      );
    });
    selection = { rowIndex: rowIndex + 1, moduleIndex: 0 };
  }

  function handleDeleteRow(rowIndex: number) {
    if (panel.rows.length <= 1) return;
    commitVisualChange((draft) => {
      draft.rows.splice(rowIndex, 1);
    });
    selection = { rowIndex: Math.max(0, rowIndex - 1), moduleIndex: 0 };
  }

  function handleMoveRow(rowIndex: number, delta: -1 | 1) {
    const target = rowIndex + delta;
    if (target < 0 || target >= panel.rows.length) return;
    commitVisualChange((draft) => {
      const [moved] = draft.rows.splice(rowIndex, 1);
      if (moved) draft.rows.splice(target, 0, moved);
    });
    if (selection?.rowIndex === rowIndex) {
      selection = { rowIndex: target, moduleIndex: selection.moduleIndex };
    }
  }

  function handleMoveModule(
    fromRow: number,
    fromIdx: number,
    toRow: number,
    toIdx: number,
  ) {
    if (fromRow === toRow && fromIdx === toIdx) return;
    commitVisualChange((draft) => {
      const srcRow = draft.rows[fromRow];
      const dstRow = draft.rows[toRow];
      if (!srcRow || !dstRow) return;
      const [moved] = srcRow.splice(fromIdx, 1);
      if (!moved) return;

      if (fromRow === toRow) {
        dstRow.splice(toIdx, 0, moved);
      } else {
        dstRow.splice(toIdx, 0, moved);
        draft.rows[fromRow] = padRow(srcRow, draft.modulesPerRow);
        draft.rows[toRow] = padRow(dstRow, draft.modulesPerRow);
      }
    });
    selection = { rowIndex: toRow, moduleIndex: toIdx };
  }

  function handleMoveSelectedSibling(delta: -1 | 1) {
    if (!selection) return;
    const row = panel.rows[selection.rowIndex];
    if (!row) return;
    const target = selection.moduleIndex + delta;
    if (target < 0 || target >= row.length) return;
    handleMoveModule(selection.rowIndex, selection.moduleIndex, selection.rowIndex, target);
  }

  function handleDuplicateSelected() {
    if (!selection) return;
    const { rowIndex, moduleIndex } = selection;
    commitVisualChange((draft) => {
      const row = draft.rows[rowIndex];
      const mod = row?.[moduleIndex];
      if (!row || !mod) return;
      row.splice(moduleIndex + 1, 0, { ...mod });
      if (draft.modulesPerRow !== null) {
        draft.rows[rowIndex] = padRow(row, draft.modulesPerRow);
      }
    });
    selection = { rowIndex, moduleIndex: moduleIndex + 1 };
  }

  function handleDeleteSelected() {
    if (!selection) return;
    const { rowIndex, moduleIndex } = selection;
    commitVisualChange((draft) => {
      const row = draft.rows[rowIndex];
      if (!row) return;
      if (draft.modulesPerRow !== null) {
        row.splice(moduleIndex, 1);
        draft.rows[rowIndex] = padRow(row, draft.modulesPerRow);
      } else if (row.length > 1) {
        row.splice(moduleIndex, 1);
      } else {
        row[0] = { icon: null, label: "", location: "", color: null, size: 1 };
      }
    });
    const nextLen = panel.rows[rowIndex]?.length ?? 0;
    selection =
      nextLen > 0
        ? { rowIndex, moduleIndex: Math.min(moduleIndex, nextLen - 1) }
        : null;
  }

  function handleYamlInput(text: string) {
    yamlText = text;
    if (yamlTimer) clearTimeout(yamlTimer);
    yamlTimer = setTimeout(() => {
      try {
        const parsed = parseYaml(text);
        panel = parsed;
        yamlErrors = [];
        scheduleSave(text, parsed);
      } catch (err) {
        if (err instanceof PanelError) {
          yamlErrors = err.problems;
        } else {
          yamlErrors = [String(err)];
        }
      }
    }, 250);
  }

  function handleFormatYaml() {
    yamlText = serializePanelToYaml(panel);
    yamlErrors = [];
    scheduleSave(yamlText, panel);
  }

  function handleExportYaml() {
    const filename = `${slugifyFilename(activeMeta?.name ?? panel.title ?? "tableau")}.yaml`;
    const exported =
      yamlErrors.length === 0
        ? serializePanelToYaml(panel, { includeHeader: true })
        : yamlText;
    const blob = new Blob([exported], { type: "application/x-yaml;charset=utf-8" });
    downloadBlob(blob, filename);
  }

  async function importYamlFile(file: File) {
    const text = await file.text();
    try {
      const parsed = parseYaml(text);
      const baseName = file.name.replace(/\.(ya?ml)$/i, "");
      const created = store.createPanel(
        parsed.title || baseName || "Tableau importé",
        text,
        parsed.format,
        parsed.rows.length,
      );
      panels = store.listPanels();
      selectStoredPanel(created.id);
      navigate("editor");
    } catch (err) {
      navigate("editor");
      yamlOpen = true;
      yamlText = text;
      yamlErrors = err instanceof PanelError ? err.problems : [String(err)];
    }
  }

  async function handleFileChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      await importYamlFile(file);
    }
    input.value = "";
  }

  async function handleDownloadPdf() {
    isGeneratingPdf = true;
    pdfError = null;
    try {
      const { bytes } = await generatePanelPdf(panel);
      const filename = `${slugifyFilename(activeMeta?.name ?? panel.title ?? "tableau")}.pdf`;
      downloadBlob(
        new Blob([bytes.slice().buffer], { type: "application/pdf" }),
        filename,
      );
      downloadToastVisible = true;
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        downloadToastVisible = false;
      }, 7000);
    } catch (err) {
      pdfError = err instanceof Error ? err.message : String(err);
    } finally {
      isGeneratingPdf = false;
    }
  }

  async function handlePreviewPdf() {
    isGeneratingPdf = true;
    pdfError = null;
    try {
      const { bytes, pages } = await generatePanelPdf(panel);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(
        new Blob([bytes.slice().buffer], { type: "application/pdf" }),
      );
      previewPages = pages;
    } catch (err) {
      pdfError = err instanceof Error ? err.message : String(err);
    } finally {
      isGeneratingPdf = false;
    }
  }

  function closePreview() {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    if (view !== "editor" || helpOpen || aiModalOpen || previewUrl) return;
    const target = event.target as HTMLElement | null;
    const isTyping =
      target?.tagName === "INPUT" ||
      target?.tagName === "TEXTAREA" ||
      target?.tagName === "SELECT" ||
      target?.isContentEditable;

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
      if (isTyping) return;
      event.preventDefault();
      if (event.shiftKey) handleRedo();
      else handleUndo();
    } else if (!isTyping && (event.key === "Delete" || event.key === "Backspace") && selection) {
      event.preventDefault();
      handleDeleteSelected();
    }
  }

  function handleWindowDragOver(event: DragEvent) {
    if (event.dataTransfer?.types.includes("Files")) {
      event.preventDefault();
      isDraggingFile = true;
    }
  }

  function handleWindowDrop(event: DragEvent) {
    isDraggingFile = false;
    const file = event.dataTransfer?.files?.[0];
    if (file && /\.(ya?ml)$/i.test(file.name)) {
      event.preventDefault();
      void importYamlFile(file);
    }
  }
</script>

<svelte:window
  onpopstate={handlePopState}
  onhashchange={() => applyHashImport(window.location.hash)}
  onkeydown={handleWindowKeydown}
  ondragover={handleWindowDragOver}
  ondragleave={() => (isDraggingFile = false)}
  ondrop={handleWindowDrop}
/>

<input
  bind:this={fileInputEl}
  type="file"
  accept=".yaml,.yml,text/yaml"
  class="hidden"
  onchange={handleFileChange}
/>

{#if view === "home"}
  <FrontPage
    {userPanels}
    activePanel={activeMeta}
    onOpenEditor={() => navigate("editor")}
    onResumePanel={handleResumeFromHome}
    onStartBlank={handleStartBlankFromHome}
    onStartSample={handleStartSampleFromHome}
    onImportYaml={() => fileInputEl?.click()}
  />
{:else}
  <div class="flex h-full flex-col overflow-hidden">
    <TopBar
      {panels}
      {activeId}
      activeFormat={panel.format}
      {saveStatus}
      canUndo={undoStack.length > 0}
      canRedo={redoStack.length > 0}
      {isGeneratingPdf}
      {yamlOpen}
      yamlErrorCount={yamlErrors.length}
      onGoHome={() => navigate("home")}
      onOpenHelp={() => (helpOpen = true)}
      onOpenAi={() => (aiModalOpen = true)}
      onSelectPanel={selectStoredPanel}
      onCreatePanel={handleCreatePanel}
      onRenamePanel={handleRenamePanel}
      onDuplicatePanel={handleDuplicatePanel}
      onDeletePanel={handleDeletePanel}
      onChangeFormat={handleChangeFormat}
      onUndo={handleUndo}
      onRedo={handleRedo}
      onImportYaml={() => fileInputEl?.click()}
      onToggleYaml={() => (yamlOpen = !yamlOpen)}
      onPreviewPdf={handlePreviewPdf}
      onDownloadPdf={handleDownloadPdf}
    />

    {#if pdfError}
      <div class="flex items-center justify-between border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800">
        <span>Erreur PDF : {pdfError}</span>
        <button type="button" onclick={() => (pdfError = null)} class="font-semibold underline">
          Fermer
        </button>
      </div>
    {/if}

    <main class="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
      <PanelCanvas
        {panel}
        {selection}
        onSelect={(sel) => (selection = sel)}
        onUpdatePanelMeta={handleUpdatePanelMeta}
        onAddModule={handleAddModule}
        onAddRow={handleAddRow}
        onDuplicateRow={handleDuplicateRow}
        onDeleteRow={handleDeleteRow}
        onMoveRow={handleMoveRow}
        onMoveModule={handleMoveModule}
      />

      <ModuleInspector
        module={selectedModule}
        rowIndex={selection?.rowIndex ?? 0}
        moduleIndex={selection?.moduleIndex ?? 0}
        rowLength={selectedRow?.length ?? 0}
        format={panel.format}
        onUpdate={handleUpdateModule}
        onMoveSibling={handleMoveSelectedSibling}
        onDuplicate={handleDuplicateSelected}
        onDelete={handleDeleteSelected}
      />
    </main>

    <YamlDrawer
      {yamlText}
      errors={yamlErrors}
      format={panel.format}
      rowCount={panel.rows.length}
      moduleCount={totalModules}
      open={yamlOpen}
      onToggle={() => (yamlOpen = !yamlOpen)}
      onOpenAi={() => (aiModalOpen = true)}
      onYamlInput={handleYamlInput}
      onFormatYaml={handleFormatYaml}
      onImportYaml={() => fileInputEl?.click()}
      onExportYaml={handleExportYaml}
    />
  </div>

  <PdfPreviewModal
    pdfUrl={previewUrl}
    pages={previewPages}
    filename={`${slugifyFilename(activeMeta?.name ?? panel.title ?? "tableau")}.pdf`}
    onClose={closePreview}
    onDownload={handleDownloadPdf}
  />

  <HelpGuideModal
    open={helpOpen}
    onClose={() => (helpOpen = false)}
    onGoHome={() => navigate("home")}
  />

  <AiPromptModal
    open={aiModalOpen}
    {panel}
    {yamlText}
    onClose={() => (aiModalOpen = false)}
  />

  {#if hashToastMessage}
    <div
      role="status"
      aria-live="polite"
      class="fixed right-4 bottom-12 z-40 flex max-w-md items-center gap-3 rounded-lg bg-emerald-900 px-4 py-3 text-xs text-emerald-50 shadow-xl ring-1 ring-white/10"
    >
      <span aria-hidden="true">✨</span>
      <span class="flex-1 font-medium">{hashToastMessage}</span>
      <button
        type="button"
        onclick={() => (hashToastMessage = null)}
        aria-label="Fermer la notification"
        class="text-emerald-300 hover:text-white"
      >
        ✕
      </button>
    </div>
  {/if}

  {#if downloadToastVisible}
    <div
      role="status"
      aria-live="polite"
      class="fixed right-4 bottom-12 z-40 flex max-w-md items-start gap-3 rounded-lg bg-slate-900 px-4 py-3 text-xs text-slate-100 shadow-xl ring-1 ring-white/10"
    >
      <span aria-hidden="true" class="text-base leading-none">🖨</span>
      <div class="flex-1 leading-relaxed">
        <strong class="text-white">PDF téléchargé !</strong>
        Imprimez en <strong>A4 paysage à 100 % (« Taille réelle »)</strong> pour conserver le pas DIN exact de 18 mm.
        <button
          type="button"
          onclick={() => {
            downloadToastVisible = false;
            helpOpen = true;
          }}
          class="ml-1 font-semibold text-sky-300 underline hover:text-sky-200"
        >
          Voir le guide
        </button>
      </div>
      <button
        type="button"
        onclick={() => (downloadToastVisible = false)}
        aria-label="Fermer la notification"
        class="text-slate-400 hover:text-white"
      >
        ✕
      </button>
    </div>
  {/if}
{/if}

{#if isDraggingFile}
  <div
    class="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#186b9c]/20 backdrop-blur-xs"
  >
    <div class="rounded-xl border-2 border-dashed border-[#186b9c] bg-white px-8 py-6 text-center shadow-xl">
      <div class="text-2xl">📄</div>
      <p class="mt-2 text-sm font-bold text-slate-900">Déposez votre fichier .yaml ici</p>
      <p class="text-xs text-slate-500">Le tableau sera importé et sauvegardé automatiquement</p>
    </div>
  </div>
{/if}
