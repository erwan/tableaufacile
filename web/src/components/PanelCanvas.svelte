<script lang="ts">
  import { MAX_MODULES_PER_ROW, type Module, type Panel } from "../../../src/panel.js";
  import { COLORS, DEFAULT_COLOR, FORMATS } from "../../../src/constants.js";
  import { iconUrl } from "../lib/pdf.js";

  export interface Selection {
    rowIndex: number;
    moduleIndex: number;
  }

  interface Props {
    panel: Panel;
    selection: Selection | null;
    onSelect: (sel: Selection | null) => void;
    onUpdatePanelMeta: (patch: Partial<Pick<Panel, "title" | "modulesPerRow" | "cutMarks">>) => void;
    onAddModule: (rowIndex: number) => void;
    onAddRow: () => void;
    onDuplicateRow: (rowIndex: number) => void;
    onDeleteRow: (rowIndex: number) => void;
    onMoveRow: (rowIndex: number, delta: -1 | 1) => void;
    onMoveModule: (fromRow: number, fromIdx: number, toRow: number, toIdx: number) => void;
  }

  let {
    panel,
    selection,
    onSelect,
    onUpdatePanelMeta,
    onAddModule,
    onAddRow,
    onDuplicateRow,
    onDeleteRow,
    onMoveRow,
    onMoveModule,
  }: Props = $props();

  let dragSource = $state<{ rowIndex: number; moduleIndex: number } | null>(null);
  let dragOver = $state<{ rowIndex: number; moduleIndex: number } | null>(null);

  const fmtSpec = $derived(FORMATS[panel.format]);
  const hasLocationBand = $derived(fmtSpec.location !== null);
  const coloredLabel = $derived(fmtSpec.coloredLabel);

  // Visual height scaling (approx 3.8px per mm, keeping exact relative proportions)
  const iconBandPx = $derived(panel.format === "3cm-app" || panel.format === "5cm" ? 56 : 38);
  const labelBandPx = $derived(
    panel.format === "3cm-app" ? 40 : panel.format === "5cm" ? 34 : panel.format === "1.8cm" ? 32 : 28,
  );
  const locBandPx = $derived(panel.format === "5cm" ? 64 : 44);

  function resolveHex(color: string | null): string {
    if (!color) return DEFAULT_COLOR;
    return COLORS[color] ?? color;
  }

  function isSelected(rowIndex: number, moduleIndex: number): boolean {
    return selection?.rowIndex === rowIndex && selection?.moduleIndex === moduleIndex;
  }

  function isDropTarget(rowIndex: number, moduleIndex: number): boolean {
    return dragOver?.rowIndex === rowIndex && dragOver?.moduleIndex === moduleIndex;
  }

  function rowSlotsUsed(row: Module[]): number {
    return row.reduce((sum, m) => sum + m.size, 0);
  }

  function handleDragStart(event: DragEvent, rowIndex: number, moduleIndex: number) {
    dragSource = { rowIndex, moduleIndex };
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", `${rowIndex}:${moduleIndex}`);
    }
  }

  function handleDragOver(event: DragEvent, rowIndex: number, moduleIndex: number) {
    if (!dragSource) return;
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "move";
    }
    dragOver = { rowIndex, moduleIndex };
  }

  function handleDrop(event: DragEvent, toRow: number, toIdx: number) {
    event.preventDefault();
    if (dragSource) {
      onMoveModule(dragSource.rowIndex, dragSource.moduleIndex, toRow, toIdx);
    }
    dragSource = null;
    dragOver = null;
  }

  function handleDragEnd() {
    dragSource = null;
    dragOver = null;
  }

  function handleModulesPerRowChange(value: string) {
    if (value === "null") {
      onUpdatePanelMeta({ modulesPerRow: null });
    } else {
      const num = Number.parseInt(value, 10);
      if (Number.isInteger(num) && num >= 1 && num <= MAX_MODULES_PER_ROW) {
        onUpdatePanelMeta({ modulesPerRow: num });
      }
    }
  }
</script>

<div class="flex flex-1 flex-col gap-4 overflow-auto bg-slate-100 p-5">
  <!-- Barre de réglages du panneau -->
  <div
    class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs shadow-2xs"
  >
    <div class="flex flex-wrap items-center gap-4">
      <label class="flex items-center gap-2 font-medium text-slate-600">
        <span>Titre PDF</span>
        <input
          type="text"
          value={panel.title}
          placeholder="Étiquettes tableau électrique"
          oninput={(e) => onUpdatePanelMeta({ title: e.currentTarget.value })}
          class="w-48 rounded border border-slate-300 px-2 py-1 text-xs text-slate-900 focus:border-[#186b9c] focus:outline-none"
        />
      </label>

      <label class="flex items-center gap-2 font-medium text-slate-600">
        <span>Modules / rangée</span>
        <select
          value={panel.modulesPerRow === null ? "null" : String(panel.modulesPerRow)}
          onchange={(e) => handleModulesPerRowChange(e.currentTarget.value)}
          class="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-[#186b9c] focus:outline-none"
        >
          <option value="null">Libre (tel qu'écrit)</option>
          {#each Array.from({ length: MAX_MODULES_PER_ROW }, (_, i) => i + 1) as n}
            <option value={String(n)}>{n} modules ({n * 18} mm)</option>
          {/each}
        </select>
      </label>

      <label class="flex cursor-pointer items-center gap-1.5 font-medium text-slate-600">
        <input
          type="checkbox"
          checked={panel.cutMarks}
          onchange={(e) => onUpdatePanelMeta({ cutMarks: e.currentTarget.checked })}
          class="h-3.5 w-3.5 accent-[#186b9c]"
        />
        <span>Repères de coupe</span>
      </label>
    </div>

    <div class="text-[11.5px] text-slate-500">
      Pas DIN exact : <strong>18 mm / module</strong> · Glisser-déposer pour réordonner
    </div>
  </div>

  <!-- Avertissements non bloquants -->
  {#if panel.warnings.length > 0}
    <div
      class="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
      role="status"
    >
      {#each panel.warnings as warning}
        <div>⚠ {warning}</div>
      {/each}
    </div>
  {/if}

  <!-- Rangées DIN -->
  <div class="flex flex-col gap-5">
    {#each panel.rows as row, rowIndex (rowIndex)}
      <div class="flex flex-col gap-1.5">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <div class="flex items-center gap-2">
            <span class="font-bold text-slate-800">Rangée {rowIndex + 1}</span>
            <span class="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700">
              {rowSlotsUsed(row)}{panel.modulesPerRow !== null ? ` / ${panel.modulesPerRow}` : ""} module{rowSlotsUsed(row) > 1 ? "s" : ""} ({rowSlotsUsed(row) * 18} mm)
            </span>
          </div>

          <div class="flex items-center gap-1">
            <button
              type="button"
              title="Monter la rangée"
              disabled={rowIndex === 0}
              onclick={() => onMoveRow(rowIndex, -1)}
              class="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
            >
              ↑
            </button>
            <button
              type="button"
              title="Descendre la rangée"
              disabled={rowIndex === panel.rows.length - 1}
              onclick={() => onMoveRow(rowIndex, 1)}
              class="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
            >
              ↓
            </button>
            <button
              type="button"
              title="Dupliquer la rangée"
              onclick={() => onDuplicateRow(rowIndex)}
              class="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600 hover:bg-slate-50"
            >
              Dupliquer
            </button>
            {#if panel.rows.length > 1}
              <button
                type="button"
                title="Supprimer la rangée"
                onclick={() => onDeleteRow(rowIndex)}
                class="rounded border border-slate-200 bg-white px-2 py-0.5 text-red-600 hover:bg-red-50"
              >
                Supprimer
              </button>
            {/if}
          </div>
        </div>

        <!-- Bandeau DIN -->
        <div
          class="overflow-x-auto rounded-md bg-white p-3 shadow-2xs {panel.cutMarks
            ? 'border border-dashed border-slate-400'
            : 'border border-slate-200'}"
        >
          <div class="flex w-fit items-stretch">
            {#each row as mod, moduleIndex (moduleIndex)}
              <button
                type="button"
                draggable="true"
                ondragstart={(e) => handleDragStart(e, rowIndex, moduleIndex)}
                ondragover={(e) => handleDragOver(e, rowIndex, moduleIndex)}
                ondrop={(e) => handleDrop(e, rowIndex, moduleIndex)}
                ondragend={handleDragEnd}
                onclick={() => onSelect({ rowIndex, moduleIndex })}
                style="width: {mod.size * 68}px;"
                class="group relative flex shrink-0 cursor-pointer flex-col border-t border-slate-800 bg-white text-center transition focus:outline-none {!hasLocationBand
                  ? 'border-b border-slate-800'
                  : ''} {isSelected(rowIndex, moduleIndex)
                  ? 'z-10 ring-2 ring-[#186b9c] ring-offset-1'
                  : 'hover:bg-slate-50/70'} {isDropTarget(rowIndex, moduleIndex)
                  ? 'ring-2 ring-amber-500'
                  : ''}"
                title={mod.label || "Module vide — cliquer pour éditer"}
              >
                <!-- Bandeau icône -->
                <div
                  style="height: {iconBandPx}px;"
                  class="flex items-center justify-center p-1"
                >
                  {#if mod.icon}
                    <img
                      src={iconUrl(mod.icon)}
                      alt={mod.icon}
                      class="max-h-full max-w-full object-contain pointer-events-none"
                      style="width: {iconBandPx - 10}px; height: {iconBandPx - 10}px;"
                    />
                  {:else}
                    <span class="text-[10px] text-slate-300 opacity-0 group-hover:opacity-100">
                      vide
                    </span>
                  {/if}
                </div>

                <!-- Bandeau libellé -->
                <div
                  style="height: {labelBandPx}px; {coloredLabel && mod.color
                    ? `background-color: ${resolveHex(mod.color)};`
                    : ''}"
                  class="flex items-center justify-center overflow-hidden px-1 leading-tight {coloredLabel && mod.color
                    ? 'border-r border-white/80 font-bold text-white'
                    : 'font-medium text-slate-900'}"
                >
                  <span class="line-clamp-2 break-words text-[9.5px]">{mod.label}</span>
                </div>

                <!-- Bandeau emplacement (3cm / 5cm uniquement) -->
                {#if hasLocationBand}
                  <div
                    style="height: {locBandPx}px; {mod.location || mod.color
                      ? `background-color: ${resolveHex(mod.color)};`
                      : ''}"
                    class="flex items-center justify-center overflow-hidden px-1 leading-tight {mod.location || mod.color
                      ? 'border-r border-white/80 font-bold text-white'
                      : 'bg-transparent'}"
                  >
                    <span class="line-clamp-3 whitespace-pre-line break-words text-[10px]">
                      {mod.location}
                    </span>
                  </div>
                {/if}
              </button>
            {/each}

            <!-- Bouton + ajouter un module -->
            {#if panel.modulesPerRow === null || rowSlotsUsed(row) < MAX_MODULES_PER_ROW}
              <button
                type="button"
                onclick={() => onAddModule(rowIndex)}
                title="Ajouter un module à cette rangée"
                class="flex w-10 shrink-0 items-center justify-center border border-l-0 border-dashed border-slate-300 bg-slate-50 text-lg font-medium text-slate-400 hover:bg-[#e6f2f9] hover:text-[#186b9c]"
              >
                +
              </button>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>

  <div>
    <button
      type="button"
      onclick={onAddRow}
      class="rounded-md border border-dashed border-slate-400 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-[#186b9c] hover:text-[#186b9c]"
    >
      + Ajouter une rangée
    </button>
  </div>
</div>
