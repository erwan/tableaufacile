<script lang="ts">
  import { FORMAT_NAMES, type FormatName } from "../../../src/constants.js";
  import type { StoredPanelMeta } from "../lib/storage.js";

  const FORMAT_TOOLTIPS: Record<FormatName, string> = {
    "1.8cm": "1.8cm (18 mm) — Porte-étiquettes fins, couleur sur le libellé",
    "3cm": "3cm (30 mm) — Standard moderne (Resi9, Drivia, Lexman)",
    "3cm-app": "3cm-app (30 mm) — Grande icône, sans bandeau emplacement",
    "5cm": "5cm (50 mm) — Anciens tableaux à grand porte-étiquette",
  };

  interface Props {
    panels: StoredPanelMeta[];
    activeId: string;
    activeFormat: FormatName;
    saveStatus: "saved" | "saving" | "error";
    canUndo: boolean;
    canRedo: boolean;
    isGeneratingPdf: boolean;
    yamlOpen: boolean;
    yamlErrorCount: number;
    onGoHome: () => void;
    onOpenHelp: () => void;
    onOpenAi: () => void;
    onSelectPanel: (id: string) => void;
    onCreatePanel: (template: "blank" | "sample-3cm" | "sample-1.8cm") => void;
    onRenamePanel: (id: string, name: string) => void;
    onDuplicatePanel: (id: string) => void;
    onDeletePanel: (id: string) => void;
    onChangeFormat: (fmt: FormatName) => void;
    onUndo: () => void;
    onRedo: () => void;
    onImportYaml: () => void;
    onToggleYaml: () => void;
    onPreviewPdf: () => void;
    onDownloadPdf: () => void;
  }

  let {
    panels,
    activeId,
    activeFormat,
    saveStatus,
    canUndo,
    canRedo,
    isGeneratingPdf,
    yamlOpen,
    yamlErrorCount,
    onGoHome,
    onOpenHelp,
    onOpenAi,
    onSelectPanel,
    onCreatePanel,
    onRenamePanel,
    onDuplicatePanel,
    onDeletePanel,
    onChangeFormat,
    onUndo,
    onRedo,
    onImportYaml,
    onToggleYaml,
    onPreviewPdf,
    onDownloadPdf,
  }: Props = $props();

  let menuOpen = $state(false);
  let renamingId = $state<string | null>(null);
  let renameDraft = $state("");

  const activeMeta = $derived(panels.find((p) => p.id === activeId));

  function startRename(meta: StoredPanelMeta) {
    renamingId = meta.id;
    renameDraft = meta.name;
  }

  function commitRename() {
    if (renamingId && renameDraft.trim()) {
      onRenamePanel(renamingId, renameDraft.trim());
    }
    renamingId = null;
  }

  function handleWindowClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (menuOpen && !target?.closest("[data-panel-menu]")) {
      menuOpen = false;
      renamingId = null;
    }
  }
</script>

<svelte:window onclick={handleWindowClick} />

<header
  class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 shadow-2xs"
>
  <div class="flex flex-wrap items-center gap-2">
    <button
      type="button"
      onclick={onGoHome}
      title="Retour à la page d'accueil"
      class="mr-1 flex items-center gap-1.5 rounded-md px-1.5 py-1 text-sm font-extrabold text-[#186b9c] transition hover:bg-[#e6f2f9]"
    >
      <span aria-hidden="true">⚡</span>
      <span>TableauFacile</span>
    </button>

    <!-- Sélecteur de tableau (localStorage) -->
    <div class="relative" data-panel-menu>
      <button
        type="button"
        class="flex items-center gap-2 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
        onclick={() => (menuOpen = !menuOpen)}
        aria-expanded={menuOpen}
      >
        <span class="max-w-48 truncate">{activeMeta?.name ?? "Tableau"}</span>
        <span class="text-slate-400">▾</span>
      </button>

      {#if menuOpen}
        <div
          class="absolute left-0 top-full z-40 mt-1.5 w-80 rounded-lg border border-slate-200 bg-white p-2 shadow-xl"
        >
          <div class="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Tableaux enregistrés (localStorage)
          </div>

          <div class="max-h-60 space-y-1 overflow-y-auto">
            {#each panels as item (item.id)}
              <div
                class="flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-xs {item.id === activeId
                  ? 'bg-[#e6f2f9] text-[#186b9c]'
                  : 'text-slate-700 hover:bg-slate-50'}"
              >
                {#if renamingId === item.id}
                  <form
                    class="flex flex-1 items-center gap-1"
                    onsubmit={(e) => {
                      e.preventDefault();
                      commitRename();
                    }}
                  >
                    <input
                      type="text"
                      bind:value={renameDraft}
                      class="w-full rounded border border-[#186b9c] bg-white px-1.5 py-0.5 text-xs text-slate-900 focus:outline-none"
                      aria-label="Nouveau nom du tableau"
                    />
                    <button
                      type="submit"
                      class="rounded bg-[#186b9c] px-1.5 py-0.5 text-[11px] font-semibold text-white"
                    >
                      OK
                    </button>
                  </form>
                {:else}
                  <button
                    type="button"
                    class="flex flex-1 flex-col items-start text-left"
                    onclick={() => {
                      onSelectPanel(item.id);
                      menuOpen = false;
                    }}
                  >
                    <span class="font-semibold">{item.name}</span>
                    <span class="text-[10.5px] text-slate-500">
                      {item.format} · {item.rowCount} rangée{item.rowCount > 1 ? "s" : ""}
                    </span>
                  </button>
                  <div class="flex items-center gap-0.5">
                    <button
                      type="button"
                      title="Renommer"
                      class="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      onclick={() => startRename(item)}
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      title="Dupliquer"
                      class="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      onclick={() => {
                        onDuplicatePanel(item.id);
                        menuOpen = false;
                      }}
                    >
                      ⧉
                    </button>
                    {#if panels.length > 1}
                      <button
                        type="button"
                        title="Supprimer"
                        class="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        onclick={() => {
                          if (confirm(`Supprimer le tableau « ${item.name} » ?`)) {
                            onDeletePanel(item.id);
                          }
                        }}
                      >
                        ✕
                      </button>
                    {/if}
                  </div>
                {/if}
              </div>
            {/each}
          </div>

          <div class="mt-2 border-t border-slate-100 pt-2">
            <div class="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Nouveau tableau
            </div>
            <div class="grid grid-cols-1 gap-1">
              <button
                type="button"
                class="rounded-md px-2 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                onclick={() => {
                  onCreatePanel("blank");
                  menuOpen = false;
                }}
              >
                + Tableau vierge (3cm)
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                onclick={() => {
                  onCreatePanel("sample-3cm");
                  menuOpen = false;
                }}
              >
                + Depuis l'exemple complet (3cm)
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                onclick={() => {
                  onCreatePanel("sample-1.8cm");
                  menuOpen = false;
                }}
              >
                + Depuis l'exemple compact (1.8cm)
              </button>
              <button
                type="button"
                class="rounded-md px-2 py-1.5 text-left text-xs font-medium text-[#186b9c] hover:bg-[#e6f2f9]"
                onclick={() => {
                  menuOpen = false;
                  onImportYaml();
                }}
              >
                ↑ Importer un fichier .yaml…
              </button>
            </div>
          </div>
        </div>
      {/if}
    </div>

    <!-- Statut sauvegarde -->
    <span
      class="inline-flex items-center gap-1.5 text-xs font-medium {saveStatus === 'error'
        ? 'text-red-600'
        : 'text-emerald-700'}"
    >
      <span
        class="h-2 w-2 rounded-full {saveStatus === 'error'
          ? 'bg-red-500'
          : saveStatus === 'saving'
            ? 'bg-amber-400'
            : 'bg-emerald-500'}"
      ></span>
      {saveStatus === "error"
        ? "Stockage plein"
        : saveStatus === "saving"
          ? "Enregistrement…"
          : "Enregistré"}
    </span>

    <!-- Annuler / Rétablir -->
    <div class="ml-1 flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 p-0.5">
      <button
        type="button"
        title="Annuler (⌘Z)"
        disabled={!canUndo}
        onclick={onUndo}
        class="rounded px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-35"
      >
        ↶
      </button>
      <button
        type="button"
        title="Rétablir (⇧⌘Z)"
        disabled={!canRedo}
        onclick={onRedo}
        class="rounded px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-35"
      >
        ↷
      </button>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-2">
    <!-- Sélecteur de format -->
    <div
      class="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5"
      role="group"
      aria-label="Format d'étiquette"
    >
      {#each FORMAT_NAMES as fmt}
        <button
          type="button"
          title={FORMAT_TOOLTIPS[fmt]}
          onclick={() => onChangeFormat(fmt)}
          class="rounded px-2 py-1 text-xs font-semibold transition {activeFormat === fmt
            ? 'bg-white text-slate-900 shadow-2xs'
            : 'text-slate-600 hover:text-slate-900'}"
        >
          {fmt}
        </button>
      {/each}
    </div>

    <!-- Assistant IA (BYO-AI) -->
    <button
      type="button"
      onclick={onOpenAi}
      title="Générer ou modifier ce tableau avec ChatGPT, Gemini, Claude ou Le Chat"
      class="inline-flex items-center gap-1 rounded-md border border-[#9cc7e0] bg-[#e6f2f9] px-2.5 py-1.5 text-xs font-semibold text-[#186b9c] transition hover:bg-[#d6eaf6]"
    >
      <span>✨ IA</span>
    </button>

    <!-- Bouton Code YAML -->
    <button
      type="button"
      onclick={onToggleYaml}
      aria-pressed={yamlOpen}
      title={yamlOpen ? "Masquer l'éditeur YAML" : "Afficher l'éditeur YAML (import / export)"}
      class="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition {yamlOpen
        ? 'border-[#186b9c] bg-[#1b2130] text-white ring-2 ring-[#186b9c]/35'
        : 'border-slate-800 bg-[#1b2130] text-white hover:bg-slate-800'}"
    >
      <span class="font-mono text-[11px]">&lt;/&gt;</span>
      <span>YAML</span>
      {#if yamlErrorCount > 0}
        <span class="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
          {yamlErrorCount}
        </span>
      {:else}
        <span class="h-2 w-2 rounded-full bg-emerald-400"></span>
      {/if}
    </button>

    <!-- Guide d'impression & formats -->
    <button
      type="button"
      onclick={onOpenHelp}
      title="Guide d'impression à 100 % et comparatif des formats"
      class="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      ? Guide
    </button>

    <!-- Aperçu & Téléchargement PDF -->
    <button
      type="button"
      disabled={isGeneratingPdf}
      onclick={onPreviewPdf}
      class="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      Aperçu PDF
    </button>
    <button
      type="button"
      disabled={isGeneratingPdf}
      onclick={onDownloadPdf}
      class="rounded-md bg-[#186b9c] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#13567e] disabled:opacity-50"
    >
      {isGeneratingPdf ? "Génération…" : "🖨 Télécharger PDF"}
    </button>
  </div>
</header>
