<script lang="ts">
  import { AVAILABLE_ICONS, normalize, resolveIcon, type IconName } from "../../../src/icons.js";
  import type { Module } from "../../../src/panel.js";
  import { COLORS, FORMATS_WITHOUT_LOCATION, type FormatName } from "../../../src/constants.js";
  import { iconUrl } from "../lib/pdf.js";

  interface Props {
    module: Module | null;
    rowIndex: number;
    moduleIndex: number;
    rowLength: number;
    format: FormatName;
    onUpdate: (patch: Partial<Module>) => void;
    onMoveSibling: (delta: -1 | 1) => void;
    onDuplicate: () => void;
    onDelete: () => void;
  }

  let {
    module,
    rowIndex,
    moduleIndex,
    rowLength,
    format,
    onUpdate,
    onMoveSibling,
    onDuplicate,
    onDelete,
  }: Props = $props();

  let iconFilter = $state("");

  const colorEntries = Object.entries(COLORS);
  const filteredIcons = $derived.by(() => {
    const q = normalize(iconFilter);
    if (!q) return AVAILABLE_ICONS;
    return AVAILABLE_ICONS.filter((stem) => stem.includes(q));
  });

  const hasLocationBand = $derived(!FORMATS_WITHOUT_LOCATION.has(format));

  const currentHexColor = $derived.by(() => {
    if (!module?.color) return "#186b9c";
    return COLORS[module.color] ?? (module.color.startsWith("#") ? module.color : "#186b9c");
  });

  function handleLabelInput(newLabel: string) {
    if (!module) return;
    const prevInferred = module.label ? resolveIcon(module.label) : null;
    const shouldAutoInfer = module.icon === null || module.icon === prevInferred;
    const nextPatch: Partial<Module> = { label: newLabel };
    if (shouldAutoInfer) {
      nextPatch.icon = newLabel ? resolveIcon(newLabel) : null;
    }
    onUpdate(nextPatch);
  }
</script>

<aside
  class="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:w-80 lg:border-l lg:border-t-0"
>
  {#if module}
    <div class="flex items-center justify-between border-b border-slate-200 px-4 py-3">
      <div>
        <h2 class="text-xs font-bold text-slate-900">
          Module R{rowIndex + 1} · #{moduleIndex + 1}
        </h2>
        <p class="text-[11px] text-slate-500">
          {module.size} module{module.size > 1 ? "s" : ""} ({module.size * 18} mm)
        </p>
      </div>
      <div class="flex items-center gap-1">
        <button
          type="button"
          title="Déplacer à gauche"
          disabled={moduleIndex === 0}
          onclick={() => onMoveSibling(-1)}
          class="rounded border border-slate-200 px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-35"
        >
          ←
        </button>
        <button
          type="button"
          title="Déplacer à droite"
          disabled={moduleIndex >= rowLength - 1}
          onclick={() => onMoveSibling(1)}
          class="rounded border border-slate-200 px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-35"
        >
          →
        </button>
        <button
          type="button"
          title="Dupliquer"
          onclick={onDuplicate}
          class="rounded border border-slate-200 px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50"
        >
          ⧉
        </button>
        <button
          type="button"
          title="Supprimer (Suppr)"
          onclick={onDelete}
          class="rounded border border-red-200 px-1.5 py-0.5 text-xs font-semibold text-red-600 hover:bg-red-50"
        >
          ✕
        </button>
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4 text-xs">
      <!-- Libellé -->
      <div>
        <label
          for="mod-label"
          class="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500"
        >
          Libellé
        </label>
        <input
          id="mod-label"
          type="text"
          value={module.label}
          placeholder="Ex : Prise de courant"
          oninput={(e) => handleLabelInput(e.currentTarget.value)}
          class="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#186b9c] focus:outline-none"
        />
      </div>

      <!-- Emplacement -->
      <div>
        <label
          for="mod-location"
          class="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500"
        >
          <span>Emplacement</span>
          {#if !hasLocationBand}
            <span class="font-normal normal-case text-amber-600">Non imprimé en {format}</span>
          {/if}
        </label>
        <textarea
          id="mod-location"
          rows="2"
          value={module.location}
          placeholder="Ex : Cuisine&#10;Cellier"
          oninput={(e) => onUpdate({ location: e.currentTarget.value })}
          class="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#186b9c] focus:outline-none"
        ></textarea>
      </div>

      <!-- Largeur -->
      <div>
        <span class="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Largeur (pas DIN 18 mm)
        </span>
        <div class="grid grid-cols-4 gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5">
          {#each [1, 2, 3, 4] as sz}
            <button
              type="button"
              onclick={() => onUpdate({ size: sz })}
              class="rounded py-1 text-xs font-semibold transition {module.size === sz
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'}"
            >
              {sz} mod.
            </button>
          {/each}
        </div>
      </div>

      <!-- Couleur -->
      <div>
        <div class="mb-1 flex items-center justify-between">
          <span class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Couleur {format === "1.8cm" ? "(bandeau libellé)" : "(bandeau bas)"}
          </span>
          {#if module.color}
            <button
              type="button"
              onclick={() => onUpdate({ color: null })}
              class="text-[11px] text-slate-500 underline hover:text-slate-800"
            >
              Réinitialiser
            </button>
          {/if}
        </div>
        <div class="flex flex-wrap items-center gap-1.5">
          {#each colorEntries as [name, hex]}
            <button
              type="button"
              title={name}
              onclick={() => onUpdate({ color: name })}
              style="background-color: {hex};"
              class="h-6 w-6 rounded-md border-2 transition {module.color === name
                ? 'scale-110 border-slate-900'
                : 'border-transparent hover:scale-105'}"
            ></button>
          {/each}

          <label
            title="Couleur personnalisée (#rrggbb)"
            class="flex h-6 cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
          >
            <input
              type="color"
              value={currentHexColor}
              oninput={(e) => onUpdate({ color: e.currentTarget.value })}
              class="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            <span>Hex</span>
          </label>
        </div>
      </div>

      <!-- Icône -->
      <div>
        <div class="mb-1 flex items-center justify-between">
          <span class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Icône ({module.icon ?? "aucune"})
          </span>
          {#if module.icon}
            <button
              type="button"
              onclick={() => onUpdate({ icon: null })}
              class="text-[11px] text-slate-500 underline hover:text-slate-800"
            >
              Retirer
            </button>
          {/if}
        </div>

        <input
          type="search"
          bind:value={iconFilter}
          placeholder="Filtrer les 31 icônes…"
          class="mb-2 w-full rounded-md border border-slate-300 px-2 py-1 text-xs focus:border-[#186b9c] focus:outline-none"
        />

        <div class="grid max-h-48 grid-cols-6 gap-1 overflow-y-auto rounded-md border border-slate-200 p-1.5">
          {#each filteredIcons as stem (stem)}
            <button
              type="button"
              title={stem}
              onclick={() => onUpdate({ icon: stem as IconName })}
              class="flex aspect-square items-center justify-center rounded border p-1 transition {module.icon ===
              stem
                ? 'border-[#186b9c] bg-[#e6f2f9] ring-1 ring-[#186b9c]'
                : 'border-slate-200 bg-white hover:border-slate-400'}"
            >
              <img src={iconUrl(stem)} alt={stem} class="h-5 w-5 object-contain" />
            </button>
          {/each}
        </div>
      </div>
    </div>
  {:else}
    <div class="flex flex-1 flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
      <div class="mb-2 text-2xl opacity-40">⚡</div>
      <p class="font-semibold text-slate-700">Aucun module sélectionné</p>
      <p class="mt-1">
        Cliquez sur un module dans le tableau pour modifier son icône, son texte, sa couleur ou sa
        largeur.
      </p>
    </div>
  {/if}
</aside>
