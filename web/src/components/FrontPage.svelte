<script lang="ts">
  import { COLORS, type FormatName } from "../../../src/constants.js";
  import { ICON_CATALOG, type IconName } from "../../../src/icons.js";
  import type { StoredPanelMeta } from "../lib/storage.js";
  import IconGlyph from "./IconGlyph.svelte";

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
      label: "Prise de courant",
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
    popular?: boolean;
    description: string;
    cta: string;
  }> = [
    {
      id: "1.8cm",
      title: "1.8 cm",
      height: "18 mm",
      description:
        "Porte-étiquettes fins. Pas de bandeau bas : la couleur habille directement le libellé.",
      cta: "Démarrer en 1.8cm",
    },
    {
      id: "3cm",
      title: "3 cm",
      height: "30 mm",
      popular: true,
      description:
        "Standard des tableaux modernes (Schneider Resi9, Legrand Drivia, Lexman).",
      cta: "Démarrer en 3cm",
    },
    {
      id: "3cm-app",
      title: "3 cm Appareil",
      height: "30 mm",
      description:
        "Hauteur 3 cm avec grande icône très lisible et libellé seul, sans bandeau emplacement.",
      cta: "Démarrer en 3cm-app",
    },
    {
      id: "5cm",
      title: "5 cm",
      height: "50 mm",
      description:
        "Anciens tableaux à grand porte-étiquette offrant un confort de lecture maximal.",
      cta: "Démarrer en 5cm",
    },
  ];

  const primaryResumePanel = $derived(
    (activePanel && !activePanel.isSample ? activePanel : userPanels[0]) ?? null,
  );
</script>

<div class="min-h-full bg-slate-50 text-slate-900">
  <!-- Barre de navigation -->
  <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3">
      <a href="/" class="flex items-center gap-2 text-base font-extrabold text-[#186b9c]">
        <span aria-hidden="true">⚡</span>
        <span>TableauFacile</span>
      </a>

      <nav class="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600">
        <a href="#comment-ca-marche" class="hover:text-[#186b9c]">Comment ça marche</a>
        <a href="#formats" class="hover:text-[#186b9c]">Formats DIN</a>
        <a href="#impression" class="hover:text-[#186b9c]">Impression</a>
        <a href="#yaml" class="hover:text-[#186b9c]">YAML / CLI</a>
        <button
          type="button"
          onclick={onOpenEditor}
          class="rounded-md bg-[#186b9c] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#13567e]"
        >
          Ouvrir l'éditeur →
        </button>
      </nav>
    </div>
  </header>

  <!-- Bandeau de reprise pour les utilisateurs déjà venus -->
  {#if primaryResumePanel}
    <div class="border-b border-[#bcd9eb] bg-[#e6f2f9] px-5 py-2.5 text-xs text-[#0f4c70]">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-bold">Bon retour !</span>
          <span>
            Vous avez {userPanels.length} tableau{userPanels.length > 1 ? "x" : ""} enregistré{userPanels.length > 1 ? "s" : ""} dans ce navigateur :
          </span>
          <strong class="text-slate-900">{primaryResumePanel.name}</strong>
          <span class="text-[#186b9c]">
            ({primaryResumePanel.format} · {primaryResumePanel.rowCount} rangée{primaryResumePanel.rowCount > 1 ? "s" : ""})
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onclick={() => onResumePanel(primaryResumePanel.id)}
            class="rounded-md bg-[#186b9c] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-[#13567e]"
          >
            Reprendre « {primaryResumePanel.name} » →
          </button>
          {#if userPanels.length > 1}
            <button
              type="button"
              onclick={onOpenEditor}
              class="rounded-md border border-[#9cc7e0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#186b9c] hover:bg-slate-50"
            >
              Tous mes tableaux ({userPanels.length})
            </button>
          {/if}
        </div>
      </div>
    </div>
  {/if}

  <!-- Hero -->
  <section class="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white px-5 py-12 lg:py-16">
    <div class="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
      <div>
        <div class="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#e6f2f9] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#186b9c]">
          Pas DIN exact · 18 mm / module
        </div>

        <h1 class="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Des étiquettes aux cotes exactes pour votre tableau électrique
        </h1>

        <p class="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Composez vos rangées visuellement avec {ICON_CATALOG.length} icônes vectorielles normalisées,
          choisissez la hauteur de votre porte-étiquette et téléchargez un PDF A4 prêt à imprimer et découper.
        </p>

        <div class="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onclick={() => onStartBlank("3cm")}
            class="rounded-lg bg-[#186b9c] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#13567e]"
          >
            ⚡ Créer mon tableau
          </button>
          <button
            type="button"
            onclick={onStartSample}
            class="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
          >
            Essayer avec un exemple
          </button>
          <button
            type="button"
            onclick={onImportYaml}
            class="rounded-lg bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
          >
            ↑ Importer un .yaml
          </button>
        </div>

        <div class="mt-6 flex flex-wrap gap-2 text-xs font-medium text-slate-600">
          <span class="rounded-full bg-slate-100 px-2.5 py-1">✓ 100 % gratuit</span>
          <span class="rounded-full bg-slate-100 px-2.5 py-1">✓ Sans compte</span>
          <span class="rounded-full bg-slate-100 px-2.5 py-1">✓ Données stockées en local</span>
          <span class="rounded-full bg-slate-100 px-2.5 py-1">✓ PDF vectoriel A4</span>
        </div>
      </div>

      <!-- Aperçu réaliste d'un bandeau DIN -->
      <div class="flex flex-col items-center lg:items-end">
        <div class="w-full max-w-lg rounded-xl border border-dashed border-slate-400 bg-white p-4 shadow-md">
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

          <div class="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-500">
            <span class="font-bold text-[#186b9c]">↔ 1 module = 18 mm exacts</span>
            <span>Format 3cm · Repères de coupe inclus</span>
          </div>
        </div>
        <p class="mt-2.5 text-center text-xs text-slate-500 lg:text-right">
          Rendu fidèle au PDF généré : les textes s'ajustent automatiquement à la largeur du module.
        </p>
      </div>
    </div>
  </section>

  <!-- Comment ça marche + Règle d'impression -->
  <section id="comment-ca-marche" class="border-b border-slate-200 bg-white px-5 py-12">
    <div class="mx-auto max-w-6xl">
      <div class="mb-7">
        <h2 class="text-xl font-bold tracking-tight text-slate-900">Comment ça marche en 3 étapes</h2>
        <p class="mt-1 text-sm text-slate-500">
          De votre tableau électrique au bandeau découpé en moins de 10 minutes.
        </p>
      </div>

      <div class="grid gap-5 md:grid-cols-3">
        <div class="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div class="mb-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#186b9c] text-xs font-extrabold text-white">
            1
          </div>
          <h3 class="text-sm font-bold text-slate-900">Mesurez &amp; composez</h3>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-600">
            Mesurez la hauteur de la fenêtre porte-étiquette de votre tableau (3 cm sur la majorité des
            tableaux récents), puis ajoutez vos disjoncteurs par glisser-déposer.
          </p>
        </div>

        <div id="impression" class="rounded-xl border border-[#bcd9eb] bg-[#f4f9fd] p-5">
          <div class="mb-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#186b9c] text-xs font-extrabold text-white">
            2
          </div>
          <h3 class="text-sm font-bold text-slate-900">Imprimez en A4 paysage à 100 %</h3>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-700">
            Téléchargez le PDF et imprimez-le en <strong>A4 paysage à « Taille réelle / 100 % »</strong>.
            Désactivez <em>Ajuster à la page</em> pour conserver exactement 18 mm par module (234 mm pour 13 modules).
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div class="mb-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#186b9c] text-xs font-extrabold text-white">
            3
          </div>
          <h3 class="text-sm font-bold text-slate-900">Découpez &amp; glissez</h3>
          <p class="mt-1.5 text-xs leading-relaxed text-slate-600">
            Coupez le long des repères gris. Astuce : imprimez sur du papier un peu épais
            (<strong>120–160 g/m²</strong>) ou protégez la bandelette au ruban adhésif transparent.
          </p>
        </div>
      </div>
    </div>
  </section>

  <!-- Comparatif visuel des 4 formats -->
  <section id="formats" class="border-b border-slate-200 bg-slate-50 px-5 py-12">
    <div class="mx-auto max-w-6xl">
      <div class="mb-7">
        <h2 class="text-xl font-bold tracking-tight text-slate-900">Quel format choisir pour votre tableau ?</h2>
        <p class="mt-1 text-sm text-slate-500">
          Cliquez sur un format pour ouvrir l'éditeur directement configuré à la bonne hauteur.
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {#each formatCards as card (card.id)}
          <div
            class="flex flex-col justify-between gap-4 rounded-xl border bg-white p-4 shadow-2xs transition hover:shadow-sm {card.popular
              ? 'border-[#186b9c] ring-1 ring-[#186b9c]/20'
              : 'border-slate-200'}"
          >
            <div>
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-base font-bold text-slate-900">{card.title}</h3>
                {#if card.popular}
                  <span class="rounded-full bg-[#e6f2f9] px-2 py-0.5 text-[10px] font-bold text-[#186b9c]">
                    Le plus courant
                  </span>
                {:else}
                  <span class="font-mono text-[11px] text-slate-500">{card.height}</span>
                {/if}
              </div>

              <!-- Aperçu proportionnel -->
              <div class="mt-3 flex h-24 items-end justify-center rounded-lg bg-slate-50 p-2.5">
                {#if card.id === "1.8cm"}
                  <div class="flex w-16 flex-col border border-slate-800 bg-white text-center">
                    <div class="flex h-6 items-center justify-center text-slate-900">
                      <IconGlyph name="prise" class="h-4 w-4" />
                    </div>
                    <div
                      style="background-color: {COLORS.bleu};"
                      class="flex h-5 items-center justify-center text-[8px] font-bold text-white"
                    >
                      Prises
                    </div>
                  </div>
                {:else if card.id === "3cm"}
                  <div class="flex w-16 flex-col border border-slate-800 bg-white text-center">
                    <div class="flex h-6 items-center justify-center text-slate-900">
                      <IconGlyph name="prise" class="h-4 w-4" />
                    </div>
                    <div class="flex h-4 items-center justify-center text-[8px] font-semibold text-slate-900">
                      Prises
                    </div>
                    <div
                      style="background-color: {COLORS.bleu};"
                      class="flex h-7 items-center justify-center text-[8px] font-bold text-white"
                    >
                      Cuisine
                    </div>
                  </div>
                {:else if card.id === "3cm-app"}
                  <div class="flex w-16 flex-col border border-slate-800 bg-white text-center">
                    <div class="flex h-10 items-center justify-center text-slate-900">
                      <IconGlyph name="prise" class="h-6 w-6" />
                    </div>
                    <div class="flex h-7 items-center justify-center text-[8.5px] font-semibold text-slate-900">
                      Prises
                    </div>
                  </div>
                {:else}
                  <div class="flex w-16 flex-col border border-slate-800 bg-white text-center">
                    <div class="flex h-8 items-center justify-center text-slate-900">
                      <IconGlyph name="prise" class="h-5 w-5" />
                    </div>
                    <div class="flex h-4 items-center justify-center text-[8px] font-semibold text-slate-900">
                      Prises
                    </div>
                    <div
                      style="background-color: {COLORS.bleu};"
                      class="flex h-9 items-center justify-center text-[8.5px] font-bold text-white"
                    >
                      Cuisine
                    </div>
                  </div>
                {/if}
              </div>

              <p class="mt-3 text-xs leading-relaxed text-slate-600">{card.description}</p>
            </div>

            <button
              type="button"
              onclick={() => onStartBlank(card.id)}
              class="w-full rounded-lg px-3 py-2 text-xs font-semibold transition {card.popular
                ? 'bg-[#186b9c] text-white hover:bg-[#13567e]'
                : 'border border-slate-300 bg-white text-slate-700 hover:border-[#186b9c] hover:text-[#186b9c]'}"
            >
              {card.cta} →
            </button>
          </div>
        {/each}
      </div>
    </div>
  </section>

  <!-- Bandeau YAML / CLI pour utilisateurs avancés -->
  <section id="yaml" class="bg-[#1b2130] px-5 py-8 text-slate-200">
    <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5">
      <div class="max-w-2xl">
        <h2 class="text-sm font-bold text-white">
          &lt;/&gt; Mode avancé : YAML bidirectionnel &amp; CLI open-source
        </h2>
        <p class="mt-1 text-xs leading-relaxed text-slate-400">
          Sauvegardez la description de votre tableau en fichier <code class="rounded bg-slate-800 px-1 py-0.5 text-slate-200">.yaml</code>,
          versionnez-la dans Git, ou glissez-déposez un fichier existant directement dans l'éditeur.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onclick={onImportYaml}
          class="rounded-md border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-slate-400 hover:bg-slate-700"
        >
          ↑ Importer un .yaml
        </button>
        <button
          type="button"
          onclick={onOpenEditor}
          class="rounded-md border border-slate-600 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-slate-400 hover:text-white"
        >
          Ouvrir l'éditeur →
        </button>
      </div>
    </div>
  </section>

  <footer class="border-t border-slate-200 bg-white px-5 py-5 text-center text-xs text-slate-500">
    ⚡ TableauFacile — Génération PDF 100 % locale dans votre navigateur · Aucune donnée envoyée sur un serveur
  </footer>
</div>
