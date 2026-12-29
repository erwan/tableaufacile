<script lang="ts">
  interface Props {
    open: boolean;
    onClose: () => void;
    onGoHome: () => void;
  }

  let { open, onClose, onGoHome }: Props = $props();

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === "Escape" && open) {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-guide-title"
      class="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
    >
      <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div>
          <h2 id="help-guide-title" class="text-sm font-bold text-slate-900">
            Guide d'impression &amp; formats DIN
          </h2>
          <p class="text-xs text-slate-500">
            Tout ce qu'il faut pour des étiquettes parfaitement alignées sur vos disjoncteurs.
          </p>
        </div>
        <button
          type="button"
          onclick={onClose}
          aria-label="Fermer le guide"
          class="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          Fermer
        </button>
      </div>

      <div class="space-y-5 overflow-y-auto p-5 text-xs text-slate-700">
        <!-- Règle d'impression -->
        <section class="rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <h3 class="font-bold text-amber-950">🖨 Règle d'or pour l'impression</h3>
          <ul class="mt-2 list-disc space-y-1 pl-4 leading-relaxed">
            <li>
              Imprimez toujours en <strong>A4 paysage</strong> à <strong>100 % / « Taille réelle »</strong>.
            </li>
            <li>
              Désactivez <em>Ajuster à la page</em> ou <em>Réduire les pages hors format</em>, sinon le pas
              DIN de 18 mm est faussé.
            </li>
            <li>
              Vérifiez à la règle : <strong>1 module = 18 mm</strong>, une rangée de 13 modules = <strong>234 mm</strong>.
            </li>
            <li>
              Conseil : utilisez du papier <strong>120–160 g/m²</strong> ou recouvrez la bandelette de ruban
              adhésif transparent avant de la glisser dans le tableau.
            </li>
          </ul>
        </section>

        <!-- Formats -->
        <section>
          <h3 class="mb-2 font-bold text-slate-900">📏 Hauteur des 4 formats</h3>
          <div class="overflow-hidden rounded-lg border border-slate-200">
            <table class="w-full border-collapse text-left text-xs">
              <thead class="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th class="border-b border-slate-200 px-3 py-2">Format</th>
                  <th class="border-b border-slate-200 px-3 py-2">Hauteur</th>
                  <th class="border-b border-slate-200 px-3 py-2">Usage conseillé</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr>
                  <td class="px-3 py-2 font-mono font-semibold text-slate-900">1.8cm</td>
                  <td class="px-3 py-2">18 mm</td>
                  <td class="px-3 py-2">Porte-étiquettes fins (couleur sur le libellé, sans bandeau bas)</td>
                </tr>
                <tr class="bg-[#f4f9fd]">
                  <td class="px-3 py-2 font-mono font-semibold text-[#186b9c]">3cm</td>
                  <td class="px-3 py-2">30 mm</td>
                  <td class="px-3 py-2">Standard moderne (Schneider Resi9, Legrand Drivia, Lexman)</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 font-mono font-semibold text-slate-900">3cm-app</td>
                  <td class="px-3 py-2">30 mm</td>
                  <td class="px-3 py-2">Tableaux 3 cm avec grande icône, sans bandeau emplacement</td>
                </tr>
                <tr>
                  <td class="px-3 py-2 font-mono font-semibold text-slate-900">5cm</td>
                  <td class="px-3 py-2">50 mm</td>
                  <td class="px-3 py-2">Anciens tableaux à grand porte-étiquette</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- Raccourcis -->
        <section>
          <h3 class="mb-2 font-bold text-slate-900">⌨️ Raccourcis &amp; astuces</h3>
          <ul class="list-disc space-y-1 pl-4 text-slate-600">
            <li><strong>Glisser-déposer</strong> un module pour le réordonner (même entre deux rangées).</li>
            <li><strong>⌘Z / Ctrl+Z</strong> pour annuler, <strong>⇧⌘Z</strong> pour rétablir, <strong>Suppr</strong> pour effacer le module sélectionné.</li>
            <li>Glissez-déposez un fichier <code>.yaml</code> n'importe où sur la fenêtre pour l'importer.</li>
            <li>Vos tableaux sont enregistrés automatiquement dans votre navigateur (<code>localStorage</code>).</li>
          </ul>
        </section>
      </div>

      <div class="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3">
        <button
          type="button"
          onclick={() => {
            onClose();
            onGoHome();
          }}
          class="text-xs font-semibold text-[#186b9c] hover:underline"
        >
          ← Retour à la page d'accueil
        </button>
        <button
          type="button"
          onclick={onClose}
          class="rounded-md bg-[#186b9c] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#13567e]"
        >
          J'ai compris
        </button>
      </div>
    </div>
  </div>
{/if}
