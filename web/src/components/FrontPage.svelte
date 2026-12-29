<script lang="ts">
  import { COLORS, type FormatName } from "../../../src/constants.js";
  import { ICON_CATALOG, type IconName } from "../../../src/icons.js";
  import type { StoredPanelMeta } from "../lib/storage.js";
  import IconGlyph from "./IconGlyph.svelte";

  const REPO_URL = "https://github.com/erwan/tableaufacile";

  interface Props {
    userPanels: StoredPanelMeta[];
    activePanel: StoredPanelMeta | null;
    onOpenEditor: () => void;
    onResumePanel: (id: string) => void;
    onStartBlank: (format: FormatName) => void;
    onStartSample: () => void;
    onImportYaml: () => void;
  }

  let {
    userPanels,
    activePanel,
    onOpenEditor,
    onResumePanel,
    onStartBlank,
    onStartSample,
    onImportYaml,
  }: Props = $props();

  const heroModules: Array<{
    icon: IconName;
    label: string;
    location: string;
    color: string;
    size: 1 | 2;
  }> = [
    {
      icon: "interrupteur-differentiel",
      label: "Interrupteur différentiel",
      location: "Type A\n40A 30mA",
      color: COLORS.gris!,
      size: 2,
    },
    {
      icon: "plaque-cuisson",
      label: "Plaque de cuisson",
      location: "Cuisine",
      color: COLORS.rouge!,
      size: 1,
    },
    {
      icon: "prise",
      label: "Prises",
      location: "Cuisine\nCellier",
      color: COLORS.bleu!,
      size: 1,
    },
    {
      icon: "eclairage",
      label: "Éclairage",
      location: "Salon",
      color: COLORS.vert!,
      size: 1,
    },
    {
      icon: "chargeur-voiture",
      label: "Borne VE",
      location: "Garage",
      color: COLORS.violet!,
      size: 1,
    },
  ];

  const formatCards: Array<{
    id: FormatName;
    title: string;
    height: string;
    description: string;
  }> = [
    {
      id: "1.8cm",
      title: "1.8 cm",
      height: "18 mm",
      description: "Porte-étiquettes fins, sans bandeau emplacement.",
    },
    {
      id: "3cm",
      title: "3 cm",
      height: "30 mm",
      description: "Standard moderne (Resi9, Drivia, Lexman).",
    },
    {
      id: "3cm-app",
      title: "3 cm app",
      height: "30 mm",
      description: "Grande icône et libellé seul, sans bandeau bas.",
    },
    {
      id: "5cm",
      title: "5 cm",
      height: "50 mm",
      description: "Anciens tableaux à grand porte-étiquette.",
    },
  ];

  const primaryResumePanel = $derived(
    (activePanel && !activePanel.isSample ? activePanel : userPanels[0]) ?? null,
  );
</script>

<div class="flex min-h-full flex-col bg-white text-slate-900">
  <!-- Barre supérieure sobre -->
  <header class="border-b border-slate-200 bg-white">
    <div class="mx-auto flex max-w-[840px] flex-wrap items-center justify-between gap-3 px-5 py-3">
      <a href="/" class="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
        <span class="text-[#186b9c]" aria-hidden="true">⚡</span>
        <span>TableauFacile</span>
      </a>

      <nav class="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-slate-900"
        >
          GitHub (MIT)
        </a>
        <a
          href="/llms.txt"
          target="_blank"
          rel="noopener noreferrer"
          class="font-mono text-[11.5px] hover:text-slate-900"
        >
          /llms.txt
        </a>
        <button
          type="button"
          onclick={onOpenEditor}
          class="rounded-md bg-[#186b9c] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#13567e]"
        >
          Ouvrir l'éditeur
        </button>
      </nav>
    </div>
  </header>

  <main class="mx-auto w-full max-w-[840px] flex-1 px-5 py-8 sm:py-10">
    <!-- Reprise discrète si l'utilisateur a déjà un tableau enregistré -->
    {#if primaryResumePanel}
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
        <div>
          Tableau enregistré dans ce navigateur :
          <strong class="text-slate-900">{primaryResumePanel.name}</strong>
          <span class="text-slate-500">
            ({primaryResumePanel.format} · {primaryResumePanel.rowCount} rangée{primaryResumePanel.rowCount > 1 ? "s" : ""})
          </span>
        </div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            onclick={() => onResumePanel(primaryResumePanel.id)}
            class="font-semibold text-[#186b9c] hover:underline"
          >
            Reprendre →
          </button>
          {#if userPanels.length > 1}
            <button
              type="button"
              onclick={onOpenEditor}
              class="text-slate-500 hover:text-slate-900 hover:underline"
            >
              Tous ({userPanels.length})
            </button>
          {/if}
        </div>
      </div>
    {/if}

    <!-- En-tête direct -->
    <section>
      <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        Étiquettes de tableau électrique au pas DIN
      </h1>

      <p class="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600">
        Composez vos rangées ({ICON_CATALOG.length} icônes vectorielles) ou éditez un fichier YAML,
        puis générez un PDF A4 prêt à imprimer et découper. Tout s'exécute localement dans votre navigateur.
      </p>

      <div class="mt-5 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onclick={() => onStartBlank("3cm")}
          class="rounded-md bg-[#186b9c] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#13567e] sm:text-sm"
        >
          Nouveau tableau (3cm)
        </button>
        <button
          type="button"
          onclick={onStartSample}
          class="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 sm:text-sm"
        >
          Ouvrir un exemple
        </button>
        <button
          type="button"
          onclick={onImportYaml}
          class="rounded-md px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:text-sm"
        >
          Importer un .yaml
        </button>
      </div>

      <!-- Aperçu réaliste d'un bandeau DIN -->
      <div class="mt-7 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 pt-5 pb-3">
        <div class="overflow-x-auto">
          <div class="mx-auto flex w-fit items-stretch">
            {#each heroModules as mod}
              <div
                style="width: {mod.size * 68}px;"
                class="flex shrink-0 flex-col border-t-2 border-r border-slate-800 bg-white text-center first:border-l"
              >
                <div class="flex h-10 items-center justify-center p-1 text-slate-900">
                  <IconGlyph name={mod.icon} class="h-6 w-6" />
                </div>
                <div class="flex h-7 items-center justify-center px-1 text-[9.5px] font-semibold leading-tight text-slate-900">
                  <span class="line-clamp-2">{mod.label}</span>
                </div>
                <div
                  style="background-color: {mod.color};"
                  class="flex h-10 items-center justify-center border-r border-white/75 px-1 text-[9.5px] font-bold leading-tight text-white"
                >
                  <span class="whitespace-pre-line">{mod.location}</span>
                </div>
              </div>
            {/each}
          </div>
        </div>

        <div class="mt-3.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
          <span>1 module = 18 mm exacts (pas DIN)</span>
          <span>Format 3cm · Repères de coupe inclus</span>
        </div>
      </div>
    </section>

    <hr class="my-8 border-slate-200" />

    <!-- Formats : 4 tuiles sobres cliquables -->
    <section id="formats">
      <h2 class="text-sm font-bold text-slate-900">
        Formats disponibles
        <span class="font-normal text-slate-500">— cliquez pour démarrer à la bonne hauteur</span>
      </h2>

      <div class="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {#each formatCards as card (card.id)}
          <button
            type="button"
            onclick={() => onStartBlank(card.id)}
            class="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3 text-left transition hover:border-[#186b9c] hover:bg-[#f8fbfd]"
          >
            <div class="flex items-baseline justify-between gap-1">
              <span class="text-xs font-bold text-slate-900">{card.title}</span>
              <span class="font-mono text-[10.5px] text-slate-500">{card.height}</span>
            </div>

            <div class="flex h-20 items-end justify-center rounded-md bg-slate-50 p-2">
              {#if card.id === "1.8cm"}
                <div class="flex w-14 flex-col border border-slate-800 bg-white text-center">
                  <div class="flex h-5 items-center justify-center text-slate-900">
                    <IconGlyph name="prise" class="h-3.5 w-3.5" />
                  </div>
                  <div
                    style="background-color: {COLORS.bleu};"
                    class="flex h-4 items-center justify-center text-[7.5px] font-bold text-white"
                  >
                    Prises
                  </div>
                </div>
              {:else if card.id === "3cm"}
                <div class="flex w-14 flex-col border border-slate-800 bg-white text-center">
                  <div class="flex h-5 items-center justify-center text-slate-900">
                    <IconGlyph name="prise" class="h-3.5 w-3.5" />
                  </div>
                  <div class="flex h-3.5 items-center justify-center text-[7.5px] font-semibold text-slate-900">
                    Prises
                  </div>
                  <div
                    style="background-color: {COLORS.bleu};"
                    class="flex h-6 items-center justify-center text-[7.5px] font-bold text-white"
                  >
                    Cuisine
                  </div>
                </div>
              {:else if card.id === "3cm-app"}
                <div class="flex w-14 flex-col border border-slate-800 bg-white text-center">
                  <div class="flex h-9 items-center justify-center text-slate-900">
                    <IconGlyph name="prise" class="h-5 w-5" />
                  </div>
                  <div class="flex h-5.5 items-center justify-center text-[8px] font-semibold text-slate-900">
                    Prises
                  </div>
                </div>
              {:else}
                <div class="flex w-14 flex-col border border-slate-800 bg-white text-center">
                  <div class="flex h-6.5 items-center justify-center text-slate-900">
                    <IconGlyph name="prise" class="h-4 w-4" />
                  </div>
                  <div class="flex h-3.5 items-center justify-center text-[7.5px] font-semibold text-slate-900">
                    Prises
                  </div>
                  <div
                    style="background-color: {COLORS.bleu};"
                    class="flex h-7.5 items-center justify-center text-[7.5px] font-bold text-white"
                  >
                    Cuisine
                  </div>
                </div>
              {/if}
            </div>

            <p class="text-[11px] leading-snug text-slate-500">{card.description}</p>
          </button>
        {/each}
      </div>
    </section>

    <hr class="my-8 border-slate-200" />

    <!-- Deux colonnes utiles : Impression + YAML / CLI / IA -->
    <section class="grid gap-6 sm:grid-cols-2">
      <div id="impression">
        <h2 class="text-sm font-bold text-slate-900">Conseils d'impression</h2>
        <ul class="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
          <li>
            Imprimez en <strong class="text-slate-900">A4 paysage à 100 % (taille réelle)</strong>,
            sans « Ajuster à la page ».
          </li>
          <li>
            Vérifiez la largeur : 13 modules doivent mesurer exactement
            <strong class="text-slate-900">234 mm</strong>.
          </li>
          <li>
            Du papier <strong class="text-slate-900">120–160 g/m²</strong> (ou un ruban adhésif
            transparent) facilite la mise en place.
          </li>
        </ul>
      </div>

      <div id="yaml">
        <h2 class="text-sm font-bold text-slate-900">Fichier YAML, CLI &amp; IA</h2>
        <p class="mt-2.5 text-xs leading-relaxed text-slate-600">
          Le tableau est un simple fichier <code class="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-900">.yaml</code>
          versionnable dans Git. Vous pouvez aussi générer le PDF en ligne de commande ou depuis une photo via votre IA
          (<a href="/llms.txt" target="_blank" rel="noopener noreferrer" class="font-mono text-[11px] text-[#186b9c] hover:underline">/llms.txt</a>).
        </p>
        <pre class="mt-2.5 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-800">npm run etiquettes -- panel.yaml -o panel.pdf</pre>
      </div>
    </section>
  </main>

  <footer class="border-t border-slate-200 bg-slate-50 px-5 py-3.5 text-[11.5px] text-slate-500">
    <div class="mx-auto flex max-w-[840px] flex-wrap items-center justify-between gap-2">
      <span>TableauFacile · Licence MIT · Génération PDF locale dans le navigateur</span>
      <div class="flex items-center gap-4">
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-[#186b9c] hover:underline"
        >
          Code source (GitHub)
        </a>
        <a
          href="/llms.txt"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:text-[#186b9c] hover:underline"
        >
          Spec /llms.txt
        </a>
      </div>
    </div>
  </footer>
</div>
