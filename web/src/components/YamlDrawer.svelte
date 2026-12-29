<script lang="ts">
  import type { FormatName } from "../../../src/constants.js";
  import { buildErrorFixPrompt, extractYamlFromAiResponse } from "../lib/ai.js";

  const HEIGHT_STORAGE_KEY = "tableaufacile:v1:yamlHeight";
  const DEFAULT_HEIGHT = 240;
  const MIN_HEIGHT = 120;

  interface Props {
    yamlText: string;
    errors: string[];
    format: FormatName;
    rowCount: number;
    moduleCount: number;
    open: boolean;
    onToggle: () => void;
    onOpenAi: () => void;
    onYamlInput: (text: string) => void;
    onFormatYaml: () => void;
    onImportYaml: () => void;
    onExportYaml: () => void;
  }

  let {
    yamlText,
    errors,
    format,
    rowCount,
    moduleCount,
    open,
    onToggle,
    onOpenAi,
    onYamlInput,
    onFormatYaml,
    onImportYaml,
    onExportYaml,
  }: Props = $props();

  function loadInitialHeight(): number {
    try {
      const raw = window.localStorage.getItem(HEIGHT_STORAGE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : NaN;
      if (Number.isFinite(parsed) && parsed >= MIN_HEIGHT) {
        return parsed;
      }
    } catch {
      // Ignore storage read failures
    }
    return DEFAULT_HEIGHT;
  }

  let copied = $state(false);
  let errorsCopied = $state(false);
  let smartPasteNotice = $state(false);
  let drawerHeight = $state<number>(loadInitialHeight());
  let isResizing = $state(false);

  let startY = 0;
  let startHeight = DEFAULT_HEIGHT;

  function clampHeight(h: number): number {
    const maxHeight = Math.max(MIN_HEIGHT + 80, window.innerHeight - 160);
    return Math.min(maxHeight, Math.max(MIN_HEIGHT, Math.round(h)));
  }

  function startResize(event: PointerEvent) {
    event.preventDefault();
    isResizing = true;
    startY = event.clientY;
    startHeight = drawerHeight;
  }

  function handleWindowPointerMove(event: PointerEvent) {
    if (!isResizing) return;
    const delta = startY - event.clientY;
    drawerHeight = clampHeight(startHeight + delta);
  }

  function handleWindowPointerUp() {
    if (!isResizing) return;
    isResizing = false;
    try {
      window.localStorage.setItem(HEIGHT_STORAGE_KEY, String(drawerHeight));
    } catch {
      // Ignore storage write failures
    }
  }

  function resetHeight() {
    drawerHeight = DEFAULT_HEIGHT;
    try {
      window.localStorage.setItem(HEIGHT_STORAGE_KEY, String(drawerHeight));
    } catch {
      // Ignore storage write failures
    }
  }

  async function copyYaml() {
    try {
      await navigator.clipboard.writeText(yamlText);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  }

  async function copyErrorsForAi() {
    try {
      await navigator.clipboard.writeText(buildErrorFixPrompt(errors, yamlText));
      errorsCopied = true;
      setTimeout(() => (errorsCopied = false), 2000);
    } catch {
      // Clipboard API may be unavailable
    }
  }

  function handlePaste(event: ClipboardEvent) {
    const pasted = event.clipboardData?.getData("text");
    if (!pasted) return;
    const { text, extracted } = extractYamlFromAiResponse(pasted);
    if (extracted) {
      event.preventDefault();
      onYamlInput(text);
      smartPasteNotice = true;
      setTimeout(() => (smartPasteNotice = false), 3000);
    }
  }
</script>

<svelte:window
  onpointermove={handleWindowPointerMove}
  onpointerup={handleWindowPointerUp}
  onpointercancel={handleWindowPointerUp}
/>

{#if !open}
  <!-- Poignée inférieure contrastée (Proposition 1) -->
  <section class="border-t-2 border-[#186b9c] bg-white shadow-[0_-4px_14px_rgba(15,23,42,0.06)]">
    <div
      role="button"
      tabindex="0"
      onclick={onToggle}
      onkeydown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
      class="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-2 transition hover:bg-slate-50"
    >
      <span class="font-mono text-xs text-slate-500">
        format: {format} · {rowCount} rangée{rowCount > 1 ? "s" : ""} · {moduleCount} modules
      </span>

      <span
        class="inline-flex items-center gap-1.5 rounded-full border border-[#9cc7e0] bg-[#e6f2f9] px-3.5 py-1 text-xs font-bold text-[#186b9c] shadow-2xs"
      >
        <span>▲</span>
        <span>Afficher le code YAML</span>
      </span>

      {#if errors.length > 0}
        <span class="text-xs font-semibold text-red-600">
          ✗ {errors.length} erreur{errors.length > 1 ? "s" : ""} YAML
        </span>
      {:else}
        <span class="text-xs font-semibold text-emerald-700">✓ YAML valide</span>
      {/if}
    </div>
  </section>
{:else}
  <section
    class="flex shrink-0 flex-col bg-[#1b2130] text-slate-100 {isResizing ? 'select-none' : ''}"
    style="height: {drawerHeight}px;"
  >
    <!-- Poignée de redimensionnement verticale -->
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="Redimensionner le panneau YAML"
      title="Glisser pour redimensionner (double-clic pour réinitialiser)"
      onpointerdown={startResize}
      ondblclick={resetHeight}
      class="group flex h-2.5 shrink-0 cursor-ns-resize items-center justify-center border-t-2 transition {isResizing
        ? 'border-[#38bdf8] bg-[#1e293b]'
        : 'border-[#186b9c] bg-[#141925] hover:border-[#38bdf8]'}"
    >
      <span
        class="h-1 w-10 rounded-full transition {isResizing
          ? 'bg-[#38bdf8]'
          : 'bg-slate-600 group-hover:bg-slate-400'}"
      ></span>
    </div>

    <div class="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-[#141925] px-4 py-1.5 text-xs">
      <button
        type="button"
        onclick={onToggle}
        class="flex items-center gap-2 font-semibold text-slate-200 hover:text-white"
      >
        <span>▾</span>
        <span>&lt;/&gt; Code YAML (synchronisation bidirectionnelle)</span>
      </button>

      <div class="flex items-center gap-3">
        {#if smartPasteNotice}
          <span class="font-medium text-sky-300">
            ✓ Bloc YAML extrait automatiquement
          </span>
        {:else if errors.length > 0}
          <span class="font-semibold text-red-400">
            ✗ {errors.length} erreur{errors.length > 1 ? "s" : ""} YAML
          </span>
        {:else}
          <span class="font-medium text-emerald-400">
            ✓ YAML valide · {rowCount} rangée{rowCount > 1 ? "s" : ""} · {moduleCount} modules
          </span>
        {/if}

        <button
          type="button"
          onclick={onOpenAi}
          class="rounded border border-sky-500/60 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200 hover:border-sky-400 hover:text-white"
        >
          ✨ Assistant IA
        </button>
        <button
          type="button"
          onclick={onImportYaml}
          class="rounded border border-slate-600 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-slate-400 hover:text-white"
        >
          ↑ Importer
        </button>
        <button
          type="button"
          onclick={onExportYaml}
          class="rounded border border-slate-600 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-slate-400 hover:text-white"
        >
          ↓ Exporter
        </button>
        <button
          type="button"
          onclick={onFormatYaml}
          class="rounded border border-slate-600 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-slate-400 hover:text-white"
        >
          Formater
        </button>
        <button
          type="button"
          onclick={copyYaml}
          class="rounded border border-slate-600 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-slate-400 hover:text-white"
        >
          {copied ? "Copié !" : "Copier"}
        </button>
        <button
          type="button"
          onclick={onToggle}
          class="rounded border border-slate-600 px-2 py-0.5 text-[11px] font-medium text-slate-300 hover:border-slate-400 hover:text-white"
        >
          Masquer
        </button>
      </div>
    </div>

    <div class="flex min-h-0 flex-1 flex-col">
      {#if errors.length > 0}
        <div class="flex max-h-28 shrink-0 flex-wrap items-start justify-between gap-2 overflow-y-auto border-b border-red-900/60 bg-red-950/60 px-4 py-2 text-xs text-red-200">
          <div class="space-y-0.5">
            {#each errors as err}
              <div>• {err}</div>
            {/each}
          </div>
          <button
            type="button"
            onclick={copyErrorsForAi}
            class="shrink-0 rounded border border-red-400/60 bg-red-900/60 px-2.5 py-1 text-[11px] font-semibold text-red-100 hover:border-red-300 hover:bg-red-800/70"
          >
            {errorsCopied ? "✓ Erreurs copiées !" : "📋 Copier les erreurs pour l'IA"}
          </button>
        </div>
      {/if}
      <textarea
        value={yamlText}
        oninput={(e) => onYamlInput(e.currentTarget.value)}
        onpaste={handlePaste}
        spellcheck="false"
        aria-label="Éditeur YAML"
        class="min-h-0 w-full flex-1 resize-none bg-[#1b2130] p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
      ></textarea>
    </div>
  </section>
{/if}
